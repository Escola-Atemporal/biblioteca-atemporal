import assert from "node:assert/strict";
import test from "node:test";
import nextConfig from "../next.config.mjs";

test("security headers protect all app routes without disabling auth", async () => {
  assert.equal(nextConfig.poweredByHeader, false);
  const routes = await nextConfig.headers();
  assert.ok(routes.some((route) => route.source === "/:path*"));

  const headers = new Map(
    routes.flatMap((route) => route.headers).map(({ key, value }) => [key, value]),
  );
  assert.equal(headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(headers.get("X-Frame-Options"), "DENY");
  assert.equal(headers.get("Referrer-Policy"), "strict-origin-when-cross-origin");
  // A CSP is intentionally not imposed until OAuth, styles and media are tested.
  assert.equal(headers.has("Content-Security-Policy"), false);
});
