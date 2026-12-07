/**
 * Integration gate for sensitive Next.js HTTP endpoints.
 * Uses only disposable localhost PostgreSQL and synthetic Auth.js accounts.
 * Never hits production Render, Neon or real user e-mail accounts.
 */
import assert from "node:assert/strict";
import test from "node:test";
import pg from "pg";
const database = "postgresql://biblioteca_ci:ci_only_not_production@127.0.0.1:5432/biblioteca_ci";
const base = new URL(process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:3791");
assert.equal(process.env.CI, "true");
assert.equal(process.env.BIBLIOTECA_CI_POSTGRES, "true");
assert.equal(process.env.BIBLIOTECA_EMAIL_ENABLED, "false");
assert.equal(process.env.DATABASE_URL, database);
assert.ok(process.env.AUTH_SECRET?.startsWith("ci-synthetic-"));
assert.equal(base.href, "http://127.0.0.1:3791/");
const db = new pg.Pool({ connectionString: database, ssl: false, connectionTimeoutMillis: 4000 });
const defaultPassword = "Synthetic-CI-Only-Password-2026!";

function browser() {
  const cookies = new Map();
  return async (path, options = {}) => {
    const headers = new Headers(options.headers ?? {});
    if (cookies.size) headers.set("Cookie", [...cookies].map(([k, v]) => k+"="+v).join("; "));
    const response = await fetch(new URL(path, base), {
      redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(15_000),
      ...options, headers,
    });
    for (const raw of response.headers.getSetCookie()) {
      const pair = raw.split(";", 1)[0];
      const index = pair.indexOf("=");
      if (index < 1) continue;
      const k = pair.slice(0, index), v = pair.slice(index + 1);
      if (v) cookies.set(k,v); else cookies.delete(k);
    }
    return response;
  };
}

async function login(request, email, password = defaultPassword) {
  const csrf = await request("/api/auth/csrf");
  assert.equal(csrf.status, 200);
  const token = (await csrf.json()).csrfToken;
  const result = await request("/api/auth/callback/credentials", {
    method: "POST",
    headers: { Origin: base.origin, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      csrfToken: token, email, password, json: "true",
      callbackUrl: new URL("/painel", base).href,
    }),
  });
  const session = await request("/api/auth/session");
  assert.equal(session.status, 200);
  assert.equal((await session.json())?.user?.email, email, "Synthetic login failed: " + result.status);
}

test("admin API and private status expose no data to anonymous requests", async () => {
  const stranger = browser();
  const status = await stranger("/api/private/status");
  assert.equal(status.status, 401);
  assert.match(status.headers.get("cache-control") ?? "", /no-store/);
  const online = await stranger("/api/private/presence/online");
  assert.ok([401,403].includes(online.status));
  assert.match(online.headers.get("cache-control") ?? "", /no-store/);
  const heartbeat = await stranger("/api/private/presence", {
    method: "POST", headers: { Origin: base.origin, "Content-Type": "application/json" },
    body: JSON.stringify({section:"Fictitious visitor"}),
  });
  assert.equal(heartbeat.status, 401);
  assert.match(heartbeat.headers.get("cache-control") ?? "", /no-store/);
});

test("authenticated presence write requires an exact non-malformed Origin", async () => {
  const member = browser();
  const email = "ci-membro@example.test";
  // Earlier synthetic tests may have changed this account's role; the endpoint
  // is available to any enabled role, but must only write its own identity.
  await db.query(
    "UPDATE biblioteca_access_accounts SET active=true,role='experiencialista' WHERE email=$1",
    [email],
  );
  await login(member, email);

  for (const value of [null,"http://not-the-library.example.test",
    "https://127.0.0.1:3791","not a valid origin",
    "http://guest@127.0.0.1:3791"]) {
    const headers = {"Content-Type":"application/json"};
    if (value !== null) headers.Origin = value;
    const response = await member("/api/private/presence", {
      method:"POST", headers,
      body:JSON.stringify({ section:"Ciclo 01.04" }),
    });
    assert.equal(response.status,403, "Untrusted Origin must fail: " + String(value));
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  }

  const success = await member("/api/private/presence", {
    method:"POST", headers: {Origin:base.origin,"Content-Type":"application/json"},
    body:JSON.stringify({section:"Ciclo 01.04", email:"forged-admin@example.test"}),
  });
  assert.equal(success.status,200);
  assert.deepEqual(await success.json(), {ok:true});
  assert.match(success.headers.get("cache-control") ?? "", /no-store/);
  const stored=await db.query("SELECT email,role,section FROM biblioteca_user_presence WHERE email=$1",[email]);
  assert.equal(stored.rows.length,1);
  assert.deepEqual(stored.rows[0],{email,role:"experiencialista",section:"Ciclo 01.04"});
  const forgery=await db.query("SELECT count(*)::int AS total FROM biblioteca_user_presence WHERE email=$1",
    ["forged-admin@example.test"]);
  assert.equal(forgery.rows[0].total,0);
});

test("admin reads presence, curator and member cannot access it", async () => {
  const admin=browser(), curator=browser(), member=browser();
  await login(admin,"ci-admin@example.test");
  // Prior CI tests rotate this particular fictional curator password.
  await login(curator,"ci-curador@example.test","Different-Synthetic-Password-2026!");
  await login(member,"ci-membro@example.test");
  const allowed=await admin("/api/private/presence/online");
  assert.equal(allowed.status,200);
  const details=await allowed.json();
  assert.ok(Array.isArray(details.people));
  assert.ok(details.people.some(p => p.email==="ci-membro@example.test"));
  for (const request of [curator,member]) {
    const denied=await request("/api/private/presence/online");
    assert.equal(denied.status,403);
    assert.match(denied.headers.get("cache-control") ?? "", /no-store/);
    assert.doesNotMatch(await denied.text(), /ci-membro@example.test/);
  }
});
test.after(async () => db.end());
