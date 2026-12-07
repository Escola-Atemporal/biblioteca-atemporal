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
  for (const account of accounts) {
    await client.query(
      "INSERT INTO biblioteca_access_accounts " +
      "(email, display_name, role, password_hash, active, created_by) " +
      "VALUES ($1, $2, $3, $4, true, 'ci-only')",
      [account.email, account.name, account.role, account.passwordHash],
    );
  }
  await client.query("COMMIT");
  process.stdout.write("OK: seeded three synthetic roles in isolated PostgreSQL 16.\n");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
