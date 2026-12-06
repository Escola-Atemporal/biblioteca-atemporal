/**
 * Real HTTP authentication flow against a disposable local Next.js instance.
 * Accounts are synthesized for CI, DATABASE_URL is empty, Gmail is disabled.
 * No real people, external providers, production URLs, or data are involved.
 */
import assert from "node:assert/strict";
import test from "node:test";

const base = new URL(process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:3790");
if (base.protocol !== "http:" || !["localhost", "127.0.0.1"].includes(base.hostname)) {
  throw new Error("Authenticated HTTP tests may only target localhost");
}
if (process.env.DATABASE_URL || !process.env.AUTH_SECRET?.startsWith("ci-synthetic-")) {
  throw new Error("Refusing auth tests outside the explicit synthetic environment");
}
const PASSWORD = "Synthetic-CI-Only-Password-2026!";

function client() {
  const cookies = new Map();
  return async (path, options = {}) => {
    const headers = new Headers(options.headers ?? {});
    if (cookies.size) headers.set("Cookie", [...cookies].map(([k,v]) => k+"="+v).join("; "));
    const response = await fetch(new URL(path, base), {
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
      ...options,
      headers,
    });
    for (const raw of response.headers.getSetCookie()) {
      const first = raw.split(";", 1)[0];
      const separator = first.indexOf("=");
      if (separator < 1) continue;
      const key = first.slice(0, separator);
      const value = first.slice(separator + 1);
      if (!value) cookies.delete(key);
      else cookies.set(key, value);
    }
    return response;
  };
}

async function signInAccount(request, email, password = PASSWORD) {
  const csrf = await request("/api/auth/csrf");
  assert.equal(csrf.status, 200, "Synthetic CSRF endpoint must be available");
  const token = (await csrf.json()).csrfToken;
  assert.ok(typeof token === "string" && token.length > 10, "Missing CSRF token");
  const result = await request("/api/auth/callback/credentials", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Origin": base.origin,
    },
    body: new URLSearchParams({
      csrfToken: token,
      email,
      password,
      callbackUrl: new URL("/painel", base).href,
      json: "true",
    }),
  });
  const sessionResult = await request("/api/auth/session");
  assert.equal(sessionResult.status, 200, "Session API must answer");
  const session = await sessionResult.json();
  assert.equal(session.user?.email, email, 
    `Synthetic login failed: callback HTTP ${result.status}, session user mismatch`);
  return session;
}

test("admin synthetic account can authenticate and access authorized status", async () => {
  const request = client();
  await signInAccount(request, "ci-admin@example.test");
  const response = await request("/api/private/status");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "authorized", role: "administrador" });
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  const admin = await request("/painel/usuarios");
  assert.equal(admin.status, 200);
  assert.match(await admin.text(), /Gestão de usuários|Gestão de.*acessos/s);
});

test("curator synthetic account is authenticated but cannot manage members", async () => {
  const request = client();
  await signInAccount(request, "ci-curador@example.test");
  const status = await request("/api/private/status");
  assert.equal(status.status, 200);
  assert.equal((await status.json()).role, "curador");
  const online = await request("/api/private/presence/online");
  assert.equal(online.status, 403, "Curators must not access administrator analytics");
});

test("member synthetic account is isolated from administrative and institutional materials", async () => {
  const request = client();
  await signInAccount(request, "ci-membro@example.test");
  const status = await request("/api/private/status");
  assert.equal(status.status, 200);
  assert.equal((await status.json()).role, "experiencialista");
  const online = await request("/api/private/presence/online");
  assert.equal(online.status, 403);
  const files = await request("/arquivos");
  assert.equal(files.status, 200);
  const html = await files.text();
  assert.match(html, /Materiais em preparação/);
  assert.doesNotMatch(html, /Acervo interno em revisão/);
  const institutional = await request("/trilhas/knowledge-transfer");
  const institutionalHtml = await institutional.text();
  assert.doesNotMatch(institutionalHtml, /Material de estudo|Entrega do projeto final/);
});

test("invalid synthetic password does not create an authenticated session", async () => {
  const request = client();
  const csrf = await request("/api/auth/csrf");
  assert.equal(csrf.status, 200);
  const token = (await csrf.json()).csrfToken;
  await request("/api/auth/callback/credentials", {
    method: "POST",
    headers: {"Content-Type":"application/x-www-form-urlencoded", "Origin":base.origin},
    body: new URLSearchParams({
      csrfToken: token,
      email: "ci-membro@example.test",
      password: "INCORRECT-CI-PASSWORD",
      callbackUrl: new URL("/painel", base).href,
      json:"true",
    }),
  });
  const session = await request("/api/auth/session");
  assert.equal(session.status, 200);
  const rejectedSession = await session.json();
  assert.equal(rejectedSession?.user?.email, undefined, "Failed credentials must not create a session");
});
