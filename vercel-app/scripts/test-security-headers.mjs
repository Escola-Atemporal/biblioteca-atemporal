import assert from "node:assert/strict";
import test from "node:test";
import nextConfig from "../next.config.mjs";

test("security headers protect all app routes without disabling auth", async () => {
  assert.equal(nextConfig.poweredByHeader, false);
  const routes = await nextConfig.headers();
  assert.ok(routes.some((route) => route.source === "/:path*"));

  const general = routes.find((route) => route.source === "/:path*");
  const headers = new Map(general.headers.map(({ key, value }) => [key, value]));
  assert.equal(headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(headers.get("X-Frame-Options"), "DENY");
  assert.equal(headers.get("Referrer-Policy"), "strict-origin-when-cross-origin");
  // A CSP is intentionally not imposed until OAuth, styles and media are tested.
  assert.equal(headers.has("Content-Security-Policy"), false);
});

test("one-time reset and invite URLs cannot be cached, referred or indexed", async () => {
  const rules = await nextConfig.headers();
  for (const path of ["/redefinir-senha/:token", "/convite/:token"]) {
    const route = rules.find((r) => r.source === path);
    assert.ok(route, `Missing protected route headers for ${path}`);
    const values = new Map(route.headers.map(({ key, value }) => [key, value]));
    assert.equal(values.get("Cache-Control"), "private, no-store");
    assert.equal(values.get("Referrer-Policy"), "no-referrer");
    assert.match(values.get("X-Robots-Tag"), /noindex.*nofollow.*noarchive/);
  }
  const general = rules.find((r) => r.source === "/:path*");
  assert.equal(general.headers.find((h) => h.key === "Referrer-Policy")?.value,
    "strict-origin-when-cross-origin");
});
