/**
 * HTTP + SQL contract checks for persisted roles, revocation and overrides.
 * This file refuses any URL other than the exact temporary CI PostgreSQL.
 * Does not touch Neon, Gmail or real Escola Atemporal accounts.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { scryptSync, randomBytes, createHash } from "node:crypto";
import pg from "pg";
const { Pool } = pg;

const expectedDb = "postgresql://biblioteca_ci:ci_only_not_production@127.0.0.1:5432/biblioteca_ci";
const url = new URL(process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:3791");
assert.equal(process.env.CI, "true");
assert.equal(process.env.BIBLIOTECA_CI_POSTGRES, "true");
assert.equal(process.env.DATABASE_URL, expectedDb);
assert.equal(process.env.BIBLIOTECA_EMAIL_ENABLED, "false");
assert.ok(process.env.AUTH_SECRET?.startsWith("ci-synthetic-"));
assert.equal(url.protocol, "http:");
assert.ok(["127.0.0.1", "localhost"].includes(url.hostname));
assert.equal(url.port, "3791");
const db = new Pool({ connectionString: expectedDb, ssl: false, connectionTimeoutMillis: 4000 });
const password = "Synthetic-CI-Only-Password-2026!";

function browser() {
  const cookies = new Map();
  return async (path, options = {}) => {
    const headers = new Headers(options.headers ?? {});
    if (cookies.size) headers.set("Cookie", [...cookies].map(([key, value]) => key + "=" + value).join("; "));
    const response = await fetch(new URL(path, url), {
      redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(15000),
      ...options, headers,
    });
    for (const raw of response.headers.getSetCookie()) {
      const [pair] = raw.split(";");
      const pos = pair.indexOf("=");
      if (pos > 0) {
        if (pair.slice(pos + 1)) cookies.set(pair.slice(0, pos), pair.slice(pos + 1));
        else cookies.delete(pair.slice(0, pos));
      }
    }
    return response;
  };
}

async function login(request, email, suppliedPassword = password) {
  const csrf = await request("/api/auth/csrf");
  assert.equal(csrf.status, 200);
  const csrfToken = (await csrf.json()).csrfToken;
  assert.ok(csrfToken);
  await request("/api/auth/callback/credentials", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Origin: url.origin },
    body: new URLSearchParams({
      csrfToken, email, password: suppliedPassword, json: "true",
      callbackUrl: new URL("/painel", url).href,
    }),
  });
  const session = await request("/api/auth/session");
  assert.equal(session.status, 200);
  return session.json();
}

async function status(request) {
  const response = await request("/api/private/status");
  return { code: response.status, json: await response.json() };
}

function newPasswordHash(value) {
  const salt = randomBytes(16);
  const digest = scryptSync(value, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return ["scrypt", "16384", "8", "1", salt.toString("hex"), digest.toString("hex")].join(":");
}

test("persisted roles and revocations are enforced on existing authenticated sessions", async () => {
  const admin = browser();
  const curator = browser();
  const member = browser();
  assert.equal((await login(admin, "ci-admin@example.test"))?.user?.email, "ci-admin@example.test");
  assert.equal((await login(curator, "ci-curador@example.test"))?.user?.email, "ci-curador@example.test");
  assert.equal((await login(member, "ci-membro@example.test"))?.user?.email, "ci-membro@example.test");
  assert.equal((await status(admin)).json.role, "administrador");
  assert.equal((await status(curator)).json.role, "curador");
  assert.equal((await status(member)).json.role, "experiencialista");

  // A real SQL role edit must apply to the session's NEXT request, not only new logins.
  await db.query("UPDATE biblioteca_access_accounts SET role=$1,updated_at=now() WHERE email=$2",
    ["curador", "ci-membro@example.test"]);
  assert.deepEqual(await status(member), { code: 200, json: { status: "authorized", role: "curador" } });

  // The deactivated user must be denied while the previous session cookie still exists.
  await db.query("UPDATE biblioteca_access_accounts SET active=false,updated_at=now() WHERE email=$1",
    ["ci-membro@example.test"]);
  const denied = await status(member);
  assert.equal(denied.code, 401, "A disabled database account must invalidate its existing JWT");
  const freshMember = browser();
  assert.equal((await login(freshMember, "ci-membro@example.test"))?.user?.email, undefined,
    "Disabled member must not be able to create a new session");

  // A valid administrator must remain authorized, and the role CHECK must reject unknown roles.
  assert.equal((await status(admin)).code, 200);
  await assert.rejects(
    () => db.query("UPDATE biblioteca_access_accounts SET role='superuser' WHERE email=$1",
      ["ci-curador@example.test"]),
    { code: "23514" },
  );
  assert.equal((await status(curator)).json.role, "curador");
});

test("individual overrides are reflected in rendered file access, not only in a policy helper", async () => {
  const curator = browser();
  assert.equal((await login(curator, "ci-curador@example.test"))?.user?.email, "ci-curador@example.test");
  let page = await curator("/arquivos");
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Catálogo temporariamente indisponível/);

  await db.query(
    "INSERT INTO biblioteca_access_overrides(email,resource,allowed,updated_by) " +
    "VALUES ($1,'drafts:read',false,$2)",
    ["ci-curador@example.test", "ci-admin@example.test"],
  );
  page = await curator("/arquivos");
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Materiais em preparação/);
  await db.query("DELETE FROM biblioteca_access_overrides WHERE email=$1 AND resource='drafts:read'",
    ["ci-curador@example.test"]);

  // A non-admin participant can be explicitly granted an editorial preview, while the catalog
  // itself remains absent from this CI test, so no real institutional file is disclosed.
  await db.query("UPDATE biblioteca_access_accounts SET active=true,role='experiencialista' WHERE email=$1",
    ["ci-membro@example.test"]);
  const member = browser();
  assert.equal((await login(member, "ci-membro@example.test"))?.user?.email, "ci-membro@example.test");
  page = await member("/arquivos");
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Materiais em preparação/);
  await db.query(
    "INSERT INTO biblioteca_access_overrides(email,resource,allowed,updated_by) " +
    "VALUES ($1,'drafts:read',true,$2)",
    ["ci-membro@example.test", "ci-admin@example.test"],
  );
  page = await member("/arquivos");
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Catálogo temporariamente indisponível/);
  assert.doesNotMatch(await (await member("/api/private/presence/online")).text(), /"people":\[/);
});

test("password rotation invalidates existing sessions and rejects old credentials", async () => {
  const email = "ci-curador@example.test";
  const newPassword = "Different-Synthetic-Password-2026!";
  const oldSession = browser();
  assert.equal((await login(oldSession, email, password))?.user?.email, email);
  assert.equal((await status(oldSession)).code, 200);
  await db.query(
    "UPDATE biblioteca_access_accounts SET password_hash=$1,password_changed_at=now() WHERE email=$2",
    [newPasswordHash(newPassword), email],
  );
  const revokedSession = await oldSession("/api/auth/session");
  assert.equal(revokedSession.status, 200);
  assert.equal((await revokedSession.json())?.user?.email, undefined,
    "Previously issued JWT must no longer produce a session after password change");
  assert.equal((await status(oldSession)).code, 401,
    "Old cookie must not authorize requests after password reset");
  const oldAttempt = browser();
  assert.equal((await login(oldAttempt, email, password))?.user?.email, undefined,
    "Old password must not authenticate after an updated database password hash");
  const newAttempt = browser();
  assert.equal((await login(newAttempt, email, newPassword))?.user?.email, email,
    "Replacement password stored in the database must authenticate");
});

test("reset tokens are unique, expirable and consumable once in disposable PostgreSQL", async () => {
  const email = "ci-membro@example.test";
  const first = createHash("sha256").update("ci-synthetic-reset-token").digest("hex");
  const inserted = await db.query(
    "INSERT INTO biblioteca_password_resets(email,token_hash,expires_at) " +
    "VALUES($1,$2,now()+interval '30 minutes') RETURNING id",
    [email, first],
  );
  assert.equal(inserted.rows.length, 1);
  await assert.rejects(
    () => db.query("INSERT INTO biblioteca_password_resets(email,token_hash,expires_at) " +
      "VALUES($1,$2,now()+interval '30 minutes')", [email, first]),
    { code: "23505" },
  );
  const consumed = await db.query(
    "UPDATE biblioteca_password_resets SET used_at=now() " +
    "WHERE token_hash=$1 AND used_at IS NULL AND expires_at>now() RETURNING id", [first],
  );
  assert.equal(consumed.rowCount, 1);
  const repeated = await db.query(
    "UPDATE biblioteca_password_resets SET used_at=now() " +
    "WHERE token_hash=$1 AND used_at IS NULL AND expires_at>now() RETURNING id", [first],
  );
  assert.equal(repeated.rowCount, 0);
  const expired = createHash("sha256").update("ci-expired-reset").digest("hex");
  await db.query("INSERT INTO biblioteca_password_resets(email,token_hash,created_at,expires_at) " +
    "VALUES($1,$2,now()-interval '2 hours',now()-interval '1 hour')", [email, expired]);
  const denied = await db.query(
    "UPDATE biblioteca_password_resets SET used_at=now() " +
    "WHERE token_hash=$1 AND used_at IS NULL AND expires_at>now() RETURNING id", [expired],
  );
  assert.equal(denied.rowCount, 0);
});

test("six-track access is denied and restored immediately by a persisted override", async () => {
  const member = browser();
  const who = "ci-membro@example.test";
  assert.equal((await login(member, who))?.user?.email, who);
  const path = "/trilhas/emocoes-e-autoconsciencia";
  const distinctive = "O que acontece em você antes de decidir?";

  const allowed = await member(path);
  assert.equal(allowed.status, 200);
  assert.match(await allowed.text(), /O que acontece em você antes de decidir\?/);

  await db.query(
    `INSERT INTO biblioteca_access_overrides(email,resource,allowed,updated_by)
     VALUES ($1,'trail:emocoes-e-autoconsciencia',false,$2)
     ON CONFLICT(email,resource) DO UPDATE SET allowed=EXCLUDED.allowed,updated_at=now()`,
    [who, "ci-admin@example.test"],
  );
  const denied = await member(path);
  const html = await denied.text();
  if ([302, 303, 307, 308].includes(denied.status)) {
    assert.match(denied.headers.get("location") ?? "", /\/painel\?acesso=restrito/);
  } else {
    assert.equal(denied.status, 200, "Unexpected denied page response");
    assert.match(html, /NEXT_REDIRECT/);
    assert.match(html, /acesso=restrito/);
  }
  assert.ok(!html.includes(distinctive), "A denied page exposed protected trail content");

  await db.query(
    `UPDATE biblioteca_access_overrides SET allowed=true,updated_at=now()
     WHERE email=$1 AND resource='trail:emocoes-e-autoconsciencia'`,
    [who],
  );
  const reallowed = await member(path);
  assert.equal(reallowed.status, 200);
  assert.match(await reallowed.text(), /O que acontece em você antes de decidir\?/);
});

test("login audit stores successful identity but pseudonymizes unknown failed attempts", async () => {
  const admin = browser();
  const email = "ci-admin@example.test";
  assert.equal((await login(admin, email))?.user?.email, email);
  const success = await db.query(
    `SELECT actor_email,target_email,details FROM biblioteca_access_audit
     WHERE action='login_success' AND target_email=$1 ORDER BY id DESC LIMIT 1`,
    [email],
  );
  assert.equal(success.rows.length, 1);
  assert.equal(success.rows[0].actor_email, email);
  assert.equal(success.rows[0].details.provider, "credentials");

  const unknown = "ci-unknown-login@example.test";
  for (let i = 0; i < 8; i++) {
    const visitor = browser();
    assert.equal((await login(visitor, unknown, "Invalid synthetic password only"))?.user?.email, undefined);
  }
  const failures = await db.query(
    `SELECT actor_email,target_email,action,details FROM biblioteca_access_audit
     WHERE action IN ('login_rejected','login_rate_limited') ORDER BY id DESC`,
  );
  const actions = new Set(failures.rows.map(row => row.action));
  assert.ok(actions.has("login_rejected"), "Expected a rejected-login audit event");
  assert.ok(actions.has("login_rate_limited"), "Expected a rate-limit audit event");
  for (const row of failures.rows) {
    assert.match(row.actor_email, /^auth:[0-9a-f]{32}$/);
    assert.equal(row.target_email, null, "Failed login must not store supplied email in clear text");
    assert.deepEqual(row.details, { provider: "credentials" });
  }
  const stored = JSON.stringify(failures.rows);
  assert.ok(!stored.includes(unknown));
  assert.ok(!stored.includes("Invalid synthetic password only"));
});

test.after(async () => { await db.end(); });
