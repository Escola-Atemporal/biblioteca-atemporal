/**
 * Real Next.js administrative Server Actions on an isolated PostgreSQL CI
 * database. Never calls Render, Neon or Gmail, and never uses real accounts.
 */
import assert from "node:assert/strict";
import test from "node:test";
import pg from "pg";

const expectedDb = "postgresql://biblioteca_ci:ci_only_not_production@127.0.0.1:5432/biblioteca_ci";
const base = new URL(process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:3791");
assert.equal(process.env.CI, "true");
assert.equal(process.env.BIBLIOTECA_CI_POSTGRES, "true");
assert.equal(process.env.DATABASE_URL, expectedDb);
assert.equal(process.env.BIBLIOTECA_EMAIL_ENABLED, "false");
assert.ok(process.env.AUTH_SECRET?.startsWith("ci-synthetic-"));
assert.equal(base.protocol, "http:");
assert.equal(base.hostname, "127.0.0.1");
assert.equal(base.port, "3791");
const db = new pg.Pool({ connectionString: expectedDb, ssl: false, connectionTimeoutMillis: 5000 });
const password = "Synthetic-CI-Only-Password-2026!";

function client() {
  const cookies = new Map();
  return async (path, options = {}) => {
    const headers = new Headers(options.headers ?? {});
    if (cookies.size) headers.set("Cookie", [...cookies].map(([name, value]) => name + "=" + value).join("; "));
    const response = await fetch(new URL(path, base), {
      redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(15_000),
      ...options, headers,
    });
    for (const raw of response.headers.getSetCookie()) {
      const [pair] = raw.split(";");
      const index = pair.indexOf("=");
      if (index <= 0) continue;
      if (pair.slice(index + 1)) cookies.set(pair.slice(0, index), pair.slice(index + 1));
      else cookies.delete(pair.slice(0, index));
    }
    return response;
  };
}

async function login(request, email, suppliedPassword = password) {
  const csrf = await request("/api/auth/csrf");
  assert.equal(csrf.status, 200);
  const token = (await csrf.json()).csrfToken;
  await request("/api/auth/callback/credentials", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Origin: base.origin },
    body: new URLSearchParams({
      csrfToken: token, email, password: suppliedPassword,
      callbackUrl: new URL("/painel", base).href, json: "true",
    }),
  });
  const session = await request("/api/auth/session");
  assert.equal(session.status, 200);
  assert.equal((await session.json())?.user?.email, email);
}

function decodeHtml(value) {
  return value.replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}
function findActionForm(html, email, type, action) {
  const forms = [...html.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/gi)].map(match => match[0]);
  const matches = forms.filter(form => {
    if (!form.includes('name="email"') || !form.includes('value="' + email + '"')) return false;
    return type === "role" ? form.includes('name="role"') :
      form.includes('name="action"') && form.includes('value="' + action + '"');
  });
  assert.equal(matches.length, 1, "Expected exactly one matching " + type + " admin form");
  return matches[0];
}
function actionPayload(form, email, type, value) {
  const data = new FormData();
  for (const [input] of form.matchAll(/<input\b[^>]*>/gi)) {
    const name = input.match(/\bname="([^"]+)"/)?.[1];
    const raw = input.match(/\bvalue="([^"]*)"/)?.[1] ?? "";
    if (name?.startsWith("$ACTION_") || name === "email" || name === "action") {
      data.set(decodeHtml(name), decodeHtml(raw));
    }
  }
  assert.ok([...data.keys()].some(name => name.startsWith("$ACTION_")), "Missing Next.js Server Action identifier");
  data.set("email", email);
  if (type === "role") data.set("role", value);
  else data.set("action", value);
  return data;
}
async function submitForm(request, email, type, value) {
  const page = await request("/painel/usuarios");
  assert.equal(page.status, 200, "Admin panel unavailable");
  const html = await page.text();
  assert.match(html, /Pessoas cadastradas/);
  const form = findActionForm(html, email, type, value);
  const response = await request("/painel/usuarios", {
    method: "POST", headers: { Origin: base.origin },
    body: actionPayload(form, email, type, value),
  });
  assert.ok([200, 303].includes(response.status),
    "Unexpected admin Server Action response: " + response.status);
}
async function account(email) {
  const r = await db.query(
    "SELECT role,active FROM biblioteca_access_accounts WHERE email=$1", [email],
  );
  assert.equal(r.rows.length, 1);
  return r.rows[0];
}
async function eventCount(email, event) {
  const r = await db.query(
    "SELECT count(*)::int AS count FROM biblioteca_access_audit WHERE target_email=$1 AND action=$2",
    [email, event],
  );
  return r.rows[0].count;
}

test("admin form changes persisted role, refuses curator escalation and avoids duplicate audits", async () => {
  const admin = client();
  const curator = client();
  const member = client();
  await login(admin, "ci-admin@example.test");
  await login(curator, "ci-curador@example.test", "Different-Synthetic-Password-2026!");
  await login(member, "ci-membro@example.test");

  assert.equal((await account("ci-membro@example.test")).role, "experiencialista");
  // A curator cannot open the admin panel and cannot obtain a signed action
  // from their own session. Direct URL access must not grant authority.
  const denied = await curator("/painel/usuarios");
  const deniedHtml = await denied.text();
  assert.doesNotMatch(deniedHtml, /name="role"[^>]*>/);
  assert.equal((await account("ci-membro@example.test")).role, "experiencialista");

  // A curator with a copied Server Action identifier must also fail the
  // authorization check on the server, not just be denied the interface.
  const adminPage = await admin("/painel/usuarios");
  assert.equal(adminPage.status, 200);
  const forgedForm = findActionForm(
    await adminPage.text(), "ci-membro@example.test", "role", "administrador",
  );
  await curator("/painel/usuarios", {
    method: "POST", headers: { Origin: base.origin },
    body: actionPayload(forgedForm, "ci-membro@example.test", "role", "administrador"),
  });
  assert.equal((await account("ci-membro@example.test")).role, "experiencialista",
    "Curator must not be allowed to change role via a copied action identifier");

  const before = await eventCount("ci-membro@example.test", "role_changed");
  await submitForm(admin, "ci-membro@example.test", "role", "curador");
  assert.equal((await account("ci-membro@example.test")).role, "curador");
  const status = await member("/api/private/status");
  assert.equal(status.status, 200);
  assert.equal((await status.json()).role, "curador");
  assert.equal(await eventCount("ci-membro@example.test", "role_changed"), before + 1);

  // Repeating an unchanged choice should not create duplicate security events.
  await submitForm(admin, "ci-membro@example.test", "role", "curador");
  assert.equal(await eventCount("ci-membro@example.test", "role_changed"), before + 1);
});

test("deactivation survives a broken outbox and revokes existing login", async () => {
  const admin = client();
  const member = client();
  await login(admin, "ci-admin@example.test");
  await login(member, "ci-membro@example.test");
  const email = "ci-membro@example.test";
  const prior = await eventCount(email, "account_deactivated");
  const initial = await account(email);
  assert.equal(initial.active, true);
  let renamed = false;
  try {
    // Simulate a notification storage outage on the disposable test database.
    await db.query("ALTER TABLE biblioteca_email_outbox RENAME TO biblioteca_email_outbox_ci_unavailable");
    renamed = true;
    await submitForm(admin, email, "status", "deactivate");
    assert.equal((await account(email)).active, false,
      "Security action must commit despite unavailable notification queue");
    assert.equal(await eventCount(email, "account_deactivated"), prior + 1);
    const denied = await member("/api/private/status");
    assert.equal(denied.status, 401, "Old JWT must be revoked immediately");

    await submitForm(admin, email, "status", "activate");
    assert.equal((await account(email)).active, true);
    assert.equal(await eventCount(email, "account_activated"), 1);
  } finally {
    if (renamed) {
      await db.query("ALTER TABLE biblioteca_email_outbox_ci_unavailable RENAME TO biblioteca_email_outbox");
    }
  }
});

test("the sole active administrator cannot be demoted or deactivated by policy", async () => {
  const admin = client();
  await login(admin, "ci-admin@example.test");
  // A self-targeting request is not exposed in admin forms.
  const page = await admin("/painel/usuarios");
  assert.equal(page.status, 200);
  const html = await page.text();
  const adminForms = [...html.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/gi)]
    .map(match => match[0]).filter(form => form.includes('value="ci-admin@example.test"'));
  assert.equal(adminForms.some(form => form.includes('name="action"')), false);
  assert.equal(adminForms.some(form => form.includes('name="role"')), false);
  const admins = await db.query(
    "SELECT count(*)::int AS count FROM biblioteca_access_accounts WHERE active=true AND role='administrador'",
  );
  assert.equal(admins.rows[0].count, 1);
  assert.equal((await account("ci-admin@example.test")).active, true);
  assert.equal((await account("ci-admin@example.test")).role, "administrador");
});

test.after(async () => { await db.end(); });
