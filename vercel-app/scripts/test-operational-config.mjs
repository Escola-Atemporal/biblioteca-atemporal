/**
 * Static regression checks for institutional monitoring targets and the web health contract.
 * They do not call production services or claim to measure production availability.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const read = (relativePath) => readFileSync(new URL("../../" + relativePath, import.meta.url), "utf8");
const site = "https://biblioteca-atemporal-institucional.onrender.com";
const legacy = "https://biblioteca-atemporal-web.onrender.com";

test("scheduled access checks target the institutional service", () => {
  const workflow = read(".github/workflows/biblioteca-security-audit.yml");
  assert.ok(workflow.includes('base="' + site + '"'));
  assert.ok(!workflow.includes(legacy));
  assert.ok(workflow.includes('"/trilhas/knowledge-transfer"'));
  assert.ok(workflow.includes('"/painel/caderno"'));
});

test("scheduled availability checks target the institutional service", () => {
  const workflow = read(".github/workflows/render-keepalive.yml");
  assert.ok(workflow.includes('"' + site + '/"'));
  assert.ok(!workflow.includes(legacy));
});

test("web health endpoint is public, minimal and uncached", () => {
  const route = read("vercel-app/app/api/health/route.ts");
  assert.match(route, /export\s+async\s+function\s+GET\s*\(/);
  assert.match(route, /"Cache-Control": "no-store"/);
  assert.match(route, /status: "ok"/);
  assert.doesNotMatch(route, /auth\(|dbQuery|DATABASE_URL|process\.env/);
});
