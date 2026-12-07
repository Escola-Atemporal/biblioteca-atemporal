/**
 * Exercise a real Next.js Server Action password reset on localhost with
 * PostgreSQL fixtures. No Gmail, no Neon and no production credentials.
 * The raw token is never printed or placed into the repository.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { createHash, randomBytes } from "node:crypto";
import pg from "pg";

const expectedDb = "postgresql://biblioteca_ci:ci_only_not_production@127.0.0.1:5432/biblioteca_ci";
const base = new URL(process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:3791");
assert.equal(process.env.CI, "true");
assert.equal(process.env.BIBLIOTECA_CI_POSTGRES, "true");
assert.equal(process.env.DATABASE_URL, expectedDb);
assert.equal(process.env.BIBLIOTECA_EMAIL_ENABLED, "false");
assert.ok(process.env.AUTH_SECRET?.startsWith("ci-synthetic-"));
assert.equal(base.hostname, "127.0.0.1");
assert.equal(base.protocol, "http:");
assert.equal(base.port, "3791");

const { Pool } = pg;
const db = new Pool({ connectionString: expectedDb, ssl: false, connectionTimeoutMillis: 5000 });
const email = "ci-reset@example.test";
const oldPassword = "Synthetic-CI-Only-Password-2026!";
const newPassword = "Reset-CI-New-Password-2026!";

async function send(path, options = {}) {
  return fetch(new URL(path, base), {
    redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(15000), ...options,
  });
}
const sha = (text) => createHash("sha256").update(text).digest("hex");
const issueToken = async (token, age = "now()") => {
  const tokenHash = sha(token);
  await db.query(
    "INSERT INTO biblioteca_password_resets(email,token_hash,created_at,expires_at) " +
    "VALUES($1,$2," + age + "," + age + "+interval '60 minutes')",
    [email, tokenHash],
  );
  return tokenHash;
};
const isFormAvailable = html => /name="password"|name="confirmation"/.test(html);
function decodeHtml(value) {
  return value.replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}
function serverActionFields(html) {
  const fields = [];
  for (const m of html.matchAll(/<input\b[^>]*>/gi)) {
    const input = m[0];
    const name = input.match(/\bname="([^"]*)"/)?.[1];
    const value = input.match(/\bvalue="([^"]*)"/)?.[1] ?? "";
    if (name?.startsWith("$ACTION_")) fields.push([decodeHtml(name), decodeHtml(value)]);
  }
  return fields;
}
async function authSession(password) {
  const csrf = await send("/api/auth/csrf");
  assert.equal(csrf.status, 200);
  const cookie = csrf.headers.getSetCookie().map(x => x.split(";",1)[0]).join("; ");
  const token = (await csrf.json()).csrfToken;
  const callback = await send("/api/auth/callback/credentials", {
    method: "POST", headers: { Origin: base.origin, Cookie: cookie,
      "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      csrfToken: token, email, password, json: "true",
      callbackUrl: new URL("/painel", base).href,
    }),
  });
  const sessionCookie = [...callback.headers.getSetCookie(), ...csrf.headers.getSetCookie()]
    .map(x => x.split(";",1)[0]).join("; ");
  const session = await send("/api/auth/session", { headers: { Cookie: sessionCookie } });
  assert.equal(session.status, 200);
  return (await session.json())?.user?.email;
}

test("reset page hides invalid, consumed and expired tokens", async () => {
  const randomInvalid = randomBytes(32).toString("base64url");
  const invalid = await send("/redefinir-senha/" + randomInvalid);
  assert.equal(invalid.status, 200);
  assert.match(await invalid.text(), /Link indisponível/);

  const expiredToken = randomBytes(32).toString("base64url");
  await issueToken(expiredToken, "now()-interval '3 hours'");
  const expired = await send("/redefinir-senha/" + expiredToken);
  assert.equal(expired.status, 200);
  assert.match(await expired.text(), /Link indisponível/);
});

test("single-use reset form changes password and enqueues only encrypted notification", async () => {
  assert.equal(await authSession(oldPassword), email, "Fixture password should work before reset");
  const token = randomBytes(32).toString("base64url");
  const tokenHash = await issueToken(token);
  const response = await send("/redefinir-senha/" + token);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.ok(isFormAvailable(html), "Valid reset should render a password form");
  const actionFields = serverActionFields(html);
  assert.ok(actionFields.length > 0, "Missing Server Action fields in HTML");

  // A valid token must not be consumed when a predictable or weak password is submitted.
  for (const weakPassword of ["menos-de-15", "Biblioteca Atemporal"]) {
    const attempt = new FormData();
    for (const [key, value] of actionFields) attempt.set(key, value);
    attempt.set("token", token);
    attempt.set("password", weakPassword);
    attempt.set("confirmation", weakPassword);
    const rejected = await send("/redefinir-senha/" + token, {
      method: "POST", headers: { Origin: base.origin }, body: attempt,
    });
    assert.equal(rejected.status, 200, "Invalid passphrase must return a form error");
    const unchanged = await db.query(
      "SELECT used_at IS NULL AS available FROM biblioteca_password_resets WHERE token_hash=$1",
      [tokenHash],
    );
    assert.equal(unchanged.rows[0]?.available, true, "Weak password consumed the reset token");
  }

  const body = new FormData();
  for (const [key, value] of actionFields) body.set(key, value);
  body.set("token", token);
  body.set("password", newPassword);
  body.set("confirmation", newPassword);
  const submitted = await send("/redefinir-senha/" + token, {
    method: "POST", headers: { Origin: base.origin }, body,
  });
  assert.ok([200, 303].includes(submitted.status),
    "Unexpected Server Action HTTP result: " + submitted.status);

  const records = await db.query(
    "SELECT used_at IS NOT NULL AS consumed FROM biblioteca_password_resets WHERE token_hash=$1",
    [tokenHash],
  );
  assert.equal(records.rows[0]?.consumed, true, "Token not consumed by Next.js action");
  const audits = await db.query(
    "SELECT count(*)::int AS count FROM biblioteca_access_audit WHERE target_email=$1 AND action='password_changed'",
    [email],
  );
  assert.equal(audits.rows[0]?.count, 1, "Password audit event missing");
  const outbox = await db.query(
    "SELECT status,encrypted_payload,kind,attempts FROM biblioteca_email_outbox WHERE recipient=$1",
    [email],
  );
  assert.equal(outbox.rows.length, 1, "Notification was not queued");
  assert.equal(outbox.rows[0].kind, "password_changed");
  assert.equal(outbox.rows[0].status, "pending", "No Gmail sends permitted in CI");
  assert.equal(outbox.rows[0].attempts, 0);
  assert.ok(!outbox.rows[0].encrypted_payload.includes(newPassword), "Outbox leaked new password");
  assert.ok(!outbox.rows[0].encrypted_payload.includes(token), "Outbox leaked reset token");
  assert.equal(await authSession(oldPassword), undefined, "Old password still accepted after reset");
  assert.equal(await authSession(newPassword), email, "New password was not accepted");

  const second = await send("/redefinir-senha/" + token);
  assert.equal(second.status, 200);
  assert.match(await second.text(), /Link indisponível/, "Used token should not display reset form");
});

test.after(async () => db.end());
