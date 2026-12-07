import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { LEARNING_TRAILS } from "../lib/learning-progress.ts";
import { can } from "../lib/permissions.ts";
import { resolveIndividualDecision } from "../lib/individual-access-policy.ts";

const source = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("all six published learning trails enforce their own server-side access gate", () => {
  assert.equal(LEARNING_TRAILS.length, 6);
  const seen = new Set();
  for (const trail of LEARNING_TRAILS) {
    assert.ok(!seen.has(trail.slug), "Duplicate learning trail slug");
    seen.add(trail.slug);
    const body = source("app/trilhas/" + trail.slug + "/page.tsx");
    assert.match(body, /import \{ permittedTrail \} from/);
    assert.ok(body.includes('permittedTrail(session?.user?.email,"' + trail.slug + '")'),
      "Missing trail-specific access check: " + trail.slug);
    assert.match(body, /redirect\("\/painel\?acesso=restrito"\)/);
    assert.match(body, /export const dynamic = "force-dynamic"/);
  }
  const base = source("app/trilhas/layout.tsx");
  assert.match(base, /authConfigured/);
  assert.match(base, /can\(role, "tracks:read"\)/);
  const institutional = source("app/trilhas/knowledge-transfer/page.tsx");
  assert.match(institutional, /roleForEmailAsync\(email\) !== "administrador"/);
});

test("central RBAC matrix enforces least privilege for every capability", () => {
  const capabilities = ["tracks:read", "drafts:read", "users:manage", "analytics:read", "emails:manage"];
  const grants = {
    experiencialista: ["tracks:read"],
    curador: ["tracks:read", "drafts:read"],
    administrador: capabilities,
  };
  for (const [role, accepted] of Object.entries(grants)) {
    for (const capability of capabilities) {
      assert.equal(can(role, capability), accepted.includes(capability), role + "/" + capability);
    }
  }
  for (const role of [null, "outsider", undefined]) {
    for (const capability of capabilities) {
      assert.equal(can(role, capability), false);
    }
  }
});

test("resource override never turns an unauthenticated visitor into a member", () => {
  for (const yes of [true, false]) {
    assert.equal(resolveIndividualDecision(null, yes, true), false);
    assert.equal(resolveIndividualDecision("administrador", yes, !yes), yes);
  }
  assert.equal(resolveIndividualDecision("experiencialista", true, false), false);
  assert.equal(resolveIndividualDecision("experiencialista", false, true), true);
});
