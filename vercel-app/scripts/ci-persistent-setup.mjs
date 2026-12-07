/**
 * Minimum synthetic identity schema used only by GitHub Actions.
 * Mirrors the access tables inspected on Neon, without importing a single real row.
 * Always fails before connecting unless URL, user and CI flags match exactly.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import pg from "pg";
const { Pool } = pg;

const expected = "postgresql://biblioteca_ci:ci_only_not_production@127.0.0.1:5432/biblioteca_ci";
assert.equal(process.env.CI, "true", "CI is required");
assert.equal(process.env.BIBLIOTECA_CI_POSTGRES, "true", "Disposable DB flag is required");
assert.equal(process.env.DATABASE_URL, expected, "Refusing any non-disposable DB");
assert.equal(process.env.BIBLIOTECA_EMAIL_ENABLED, "false", "Outbound email must be disabled");
assert.ok(!process.env.BIBLIOTECA_PASSWORD_USERS, "No env bootstrap users in this persistence test");
const fixtureFile = fileURLToPath(new URL("./ci-auth-fixtures.mjs", import.meta.url));
const accounts = JSON.parse(execFileSync(process.execPath, [fixtureFile], { encoding: "utf8" }));
assert.equal(accounts.length, 3);
assert.ok(accounts.every(a => a.email.endsWith("@example.test")));

const client = new Pool({ connectionString: expected, ssl: false, connectionTimeoutMillis: 5000 });
try {
  await client.query("BEGIN");
  await client.query([
    "CREATE TABLE biblioteca_access_accounts (",
    "email text PRIMARY KEY CHECK(email = lower(email)),",
    "display_name text NOT NULL CHECK(char_length(trim(display_name)) BETWEEN 2 AND 120),",
    "role text NOT NULL CHECK(role IN ('administrador','curador','experiencialista')),",
    "password_hash text, active boolean NOT NULL DEFAULT true, created_by text NOT NULL,",
    "created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),",
    "password_changed_at timestamptz)"
  ].join(" "));
  await client.query([
    "CREATE TABLE biblioteca_access_overrides (",
    "email text NOT NULL REFERENCES biblioteca_access_accounts(email) ON DELETE CASCADE,",
    "resource text NOT NULL CHECK(resource IN (",
    "'drafts:read','trail:principios-e-discernimento','trail:emocoes-e-autoconsciencia',",
    "'trail:autoconhecimento-e-habitos','trail:confianca-e-colaboracao',",
    "'trail:paradoxos-da-lideranca','trail:resultados-e-legado')),",
    "allowed boolean NOT NULL, updated_by text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(),",
    "PRIMARY KEY(email, resource))"
  ].join(" "));
  await client.query([
    "CREATE TABLE biblioteca_password_resets (",
    "id uuid PRIMARY KEY DEFAULT gen_random_uuid(),",
    "email text NOT NULL REFERENCES biblioteca_access_accounts(email) ON DELETE CASCADE,",
    "token_hash text NOT NULL UNIQUE,",
    "created_at timestamptz NOT NULL DEFAULT now(),",
    "expires_at timestamptz NOT NULL CHECK (expires_at > created_at),",
    "used_at timestamptz)"
  ].join(" "));
  // Minimum read-only UI dependencies for testing the real administrative forms.
  await client.query(
    "CREATE TABLE biblioteca_access_invites (" +
    "email text NOT NULL,used_at timestamptz,expires_at timestamptz NOT NULL)",
  );
  await client.query(
    "CREATE TABLE biblioteca_membership_requests (" +
    "id uuid PRIMARY KEY DEFAULT gen_random_uuid(),full_name text NOT NULL," +
    "email text NOT NULL,context text,created_at timestamptz DEFAULT now()," +
    "status text NOT NULL DEFAULT 'pending')",
  );
  // Presence route contract; no real member records in this disposable DB.
  await client.query([
    "CREATE TABLE biblioteca_user_presence (",
    "email text PRIMARY KEY, role text NOT NULL,",
    "section text NOT NULL, last_seen_at timestamptz NOT NULL DEFAULT now(),",
    "updated_at timestamptz NOT NULL DEFAULT now())",
  ].join(" "));
  // Transactional recovery schema, structurally matched to the Neon metadata.
  await client.query([
    "CREATE TABLE biblioteca_access_audit (",
    "id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,",
    "actor_email text NOT NULL,target_email text,action text NOT NULL,",
    "details jsonb NOT NULL DEFAULT '{}'::jsonb,created_at timestamptz NOT NULL DEFAULT now())",
  ].join(" "));
  await client.query([
    "CREATE TABLE biblioteca_email_outbox (",
    "id uuid PRIMARY KEY DEFAULT gen_random_uuid(),kind text NOT NULL,",
    "recipient text NOT NULL,subject text NOT NULL,encrypted_payload text NOT NULL,",
    "dedupe_key text NOT NULL UNIQUE,status text NOT NULL DEFAULT 'pending',",
    "attempts integer NOT NULL DEFAULT 0,last_error text,provider_id text,",
    "created_at timestamptz NOT NULL DEFAULT now(),",
    "next_attempt_at timestamptz NOT NULL DEFAULT now(),sent_at timestamptz,",
    "CONSTRAINT email_status_check CHECK(status IN ('pending','sending','sent','failed')))",
  ].join(" "));
  for (const account of accounts) {
    await client.query(
      "INSERT INTO biblioteca_access_accounts " +
      "(email, display_name, role, password_hash, active, created_by) " +
      "VALUES ($1, $2, $3, $4, true, 'ci-only')",
      [account.email, account.name, account.role, account.passwordHash],
    );
  }
  // Dedicated fictional account for the reset flow (never a real user).
  await client.query(
    "INSERT INTO biblioteca_access_accounts " +
    "(email,display_name,role,password_hash,active,created_by) " +
    "VALUES($1,$2,'experiencialista',$3,true,'ci-only')",
    ["ci-reset@example.test", "Reset Ficticio", accounts[2].passwordHash],
  );
  await client.query("COMMIT");
  process.stdout.write("OK: seeded four synthetic accounts and recovery outbox in isolated PostgreSQL 16.\n");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
