/**
 * End-to-end smoke checks against a disposable local Next.js server, without
 * AUTH_SECRET, DATABASE_URL, cookies, test users or outbound production calls.
 * This is an anonymous access gate, not an authenticated user test.
 */
import assert from "node:assert/strict";
import test from "node:test";

const base = new URL(process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:3789");
if (base.protocol !== "http:" || !["localhost", "127.0.0.1"].includes(base.hostname)) {
  throw new Error("HTTP smoke tests may only target a local, disposable server");
}

async function request(path, options = {}) {
  const response = await fetch(new URL(path, base), {
    redirect: "manual",
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
    ...options,
  });
  return response;
}

test("public pages render without a session", async () => {
  for (const path of ["/", "/entrar", "/solicitar-acesso", "/esqueci-senha"]) {
    const response = await request(path);
    assert.equal(response.status, 200, `${path} should load without user data`);
    const contentType = response.headers.get("content-type") ?? "";
    assert.match(contentType, /text\/html/i, `${path} should be an HTML response`);
  }
});

test("web liveness endpoint contains only non-sensitive status", async () => {
  const response = await request("/api/health");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { service: "biblioteca-web", status: "ok" });
  assert.match(response.headers.get("cache-control") ?? "", /no-store/i);
});

test("security response headers are applied to public and protected pages", async () => {
  for (const path of ["/", "/entrar", "/api/health"]) {
    const response = await request(path);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.equal(response.headers.get("x-frame-options"), "DENY");
    assert.equal(response.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
  }
});

test("protected pages redirect anonymous visitors to login", async () => {
  for (const path of [
    "/painel",
    "/painel/usuarios",
    "/painel/caderno",
    "/arquivos",
    "/trilhas/principios-e-discernimento",
    "/trilhas/knowledge-transfer",
  ]) {
    const response = await request(path);
    if ([302, 303, 307, 308].includes(response.status)) {
      const target = new URL(response.headers.get("location") ?? "", base);
      assert.equal(target.origin, base.origin);
      assert.equal(target.pathname, "/entrar", `${path} must redirect to login`);
    } else {
      // Next.js App Router may already have streamed the loading shell (200).
      // In that case redirect() is encoded as a NEXT_REDIRECT flight instruction
      // or an HTML refresh tag, and protected content must still be absent.
      // https://nextjs.org/docs/app/api-reference/functions/redirect
      assert.equal(response.status, 200, `${path} returned unexpected status`);
      const html = await response.text();
      const flightRedirect = /NEXT_REDIRECT/.test(html) && /\\?\/entrar/.test(html);
      const metaRedirect = /<meta[^>]*http-equiv=["']refresh["'][^>]*\/entrar/i.test(html);
      assert.ok(flightRedirect || metaRedirect,
        `${path} returned 200 without a verified login redirect instruction`);
      assert.doesNotMatch(html, /Seu repertório <em>continua aqui|GERENCIAR USUÁRIOS|SESSÃO<\/strong> autenticada/i,
        `${path} must not render protected dashboard content`);
    }
  }
});

test("private API endpoints fail closed when auth/database are unavailable", async () => {
  const status = await request("/api/private/status");
  assert.equal(status.status, 503);
  assert.match(status.headers.get("cache-control") ?? "", /no-store/i);

  const online = await request("/api/private/presence/online");
  assert.equal(online.status, 503);
  assert.match(online.headers.get("cache-control") ?? "", /no-store/i);

  const presence = await request("/api/private/presence", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ section: "Anonymous CI" }),
  });
  assert.equal(presence.status, 503);
  assert.match(presence.headers.get("cache-control") ?? "", /no-store/i);
});
