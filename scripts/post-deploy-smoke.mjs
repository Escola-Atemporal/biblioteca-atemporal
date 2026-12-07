/**
 * Read-only post-deploy smoke test for the institutional Biblioteca web host.
 * A human starts the workflow after a confirmed Render deployment. It will
 * NEVER log in, read records, submit a form, mutate data or follow redirects.
 *
 * In CI, the only alternate target is an explicit disposable loopback server.
 */
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PRODUCTION_ORIGIN = "https://biblioteca-atemporal-institucional.onrender.com";
const SYNTHETIC_ORIGIN = "http://127.0.0.1:3789";
const PUBLIC_HTML = ["/", "/entrar"];
const ALLOWED_PATHS = [...PUBLIC_HTML, "/api/health", "/painel", "/api/private/status"];

export function validateTarget(value, env = process.env) {
  if (typeof value !== "string") throw new Error("Smoke target must be an explicit URL");
  let target;
  try { target = new URL(value); }
  catch { throw new Error("Smoke target must be a valid URL"); }
  if (target.pathname !== "/" || target.search || target.hash ||
      target.username || target.password || target.username || target.port &&
      !["443", "3789"].includes(target.port)) {
    throw new Error("Smoke URL must be a plain origin without path, query or credentials");
  }
  if (target.origin === PRODUCTION_ORIGIN && target.protocol === "https:") {
    return { base: target.origin, synthetic: false };
  }
  if (target.origin === SYNTHETIC_ORIGIN &&
      env.CI === "true" && env.POST_DEPLOY_SMOKE_DISPOSABLE === "true" &&
      !env.DATABASE_URL && !env.AUTH_SECRET) {
    return { base: target.origin, synthetic: true };
  }
  throw new Error("Smoke URL not on the exact approved public or disposable CI allowlist");
}

async function get(url) {
  const response = await fetch(url, {
    method: "GET",
    redirect: "manual",
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
    headers: {
      "Accept": "text/html, application/json;q=0.9",
      "Cache-Control": "no-cache",
      "User-Agent": "BibliotecaAtemporal-PostDeploy-ReadOnly/1.0",
    },
  });
  return response;
}

function verifyPrivateRedirect(result, base) {
  const status = result.status;
  if ([301,302,303,307,308].includes(status)) {
    const url = new URL(result.headers.get("location") ?? "", base);
    assert.equal(url.origin, base, "Private redirect went to another domain");
    assert.equal(url.pathname, "/entrar", "Protected route did not redirect to login");
    return;
  }
  throw new Error("Private page unexpectedly returned HTTP " + status);
}

export async function runPublicSmoke(config) {
  const base = config.base;
  const summary = [];
  for (const path of PUBLIC_HTML) {
    const response = await get(base + path);
    assert.equal(response.status, 200, "Public page unavailable: " + path);
    assert.match(response.headers.get("content-type") ?? "", /text\/html/i,
      "Public page must be HTML: " + path);
    summary.push({ path, status: response.status });
    // HTML is intentionally not printed or persisted.
    await response.arrayBuffer();
  }

  const health = await get(base + "/api/health");
  assert.equal(health.status, 200, "Web liveness endpoint unavailable");
  assert.match(health.headers.get("content-type") ?? "", /application\/json/i);
  assert.match(health.headers.get("cache-control") ?? "", /no-store/i);
  assert.equal(health.headers.get("x-content-type-options"), "nosniff");
  assert.deepEqual(await health.json(), {service:"biblioteca-web", status:"ok"});
  summary.push({ path:"/api/health", status:200 });

  const protectedPage = await get(base + "/painel");
  if (protectedPage.status === 200) {
    const body = await protectedPage.text();
    // Streaming redirects can return 200 in Next.js App Router.
    assert.match(body, /NEXT_REDIRECT|http-equiv=["']refresh/i,
      "Protected dashboard did not contain a redirect instruction");
    assert.match(body, /\/entrar|\\\/entrar/i, "Redirect must target login");
    assert.doesNotMatch(body, /GERENCIAR USUÁRIOS|SESSÃO<\/strong> autenticada/i);
  } else verifyPrivateRedirect(protectedPage, base);
  summary.push({ path:"/painel", status: protectedPage.status, result:"denied_to_anonymous" });

  const status = await get(base + "/api/private/status");
  if (config.synthetic) {
    assert.ok([401,403,503].includes(status.status), "Private CI API was not denied");
  } else {
    assert.ok([401,403].includes(status.status),
      "Production private status must reject anonymous access without reporting readiness success");
  }
  assert.match(status.headers.get("cache-control") ?? "", /no-store/i);
  summary.push({ path:"/api/private/status", status: status.status, result:"denied_to_anonymous" });

  return {
    mode: config.synthetic ? "ci-disposable-read-only" : "production-public-read-only",
    checkedPaths: summary,
    usesCredentials: false,
    modifiesData: false,
    checksPrivateLoginFunction: false,
    confirmsDatabaseReadiness: false,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const target = validateTarget(process.env.POST_DEPLOY_SMOKE_BASE);
    const result = await runPublicSmoke(target);
    process.stdout.write(JSON.stringify(result) + "\n");
  } catch (error) {
    process.stderr.write("Read-only smoke failed: " + error.message + "\n");
    process.exitCode = 1;
  }
}
