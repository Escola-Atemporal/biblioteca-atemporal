import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

test("transactional emails default to the institutional domain", () => {
  const source = readFileSync(new URL("../lib/email.ts", import.meta.url), "utf8");
  assert.match(source, /biblioteca-atemporal-institucional\.onrender\.com/);
  assert.doesNotMatch(source, /biblioteca-atemporal-web\.onrender\.com/);
  assert.match(source, /process\.env\.AUTH_URL/);
});
