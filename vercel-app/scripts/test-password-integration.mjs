import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const source = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("reset and invitation server actions enforce the shared policy", () => {
  for (const path of [
    "app/redefinir-senha/[token]/actions.ts",
    "app/convite/[token]/actions.ts",
  ]) {
    const code = source(path);
    assert.match(code, /import \{\s*validateNewPassword\s*\} from/);
    assert.match(code, /validateNewPassword\(password\)/);
    assert.match(code, /hashPassword\(password\)/);
  }
  assert.match(source("lib/password-login.ts"), /validateNewPassword\(password\)/);
});

test("invitation and reset forms provide accurate passphrase guidance", () => {
  for (const path of [
    "app/redefinir-senha/[token]/ResetPasswordForm.tsx",
    "app/convite/[token]/InvitationForm.tsx",
  ]) {
    const code = source(path);
    assert.match(code, /minLength=\{15\}/);
    assert.match(code, /15 caracteres/);
    assert.doesNotMatch(code, /12 caracteres|minLength=\{12\}/);
  }
});

function runCli(input) {
  return spawnSync(process.execPath, [new URL("./hash-password.mjs", import.meta.url).pathname], {
    input, encoding: "utf8", timeout: 15_000,
  });
}
test("offline scrypt hashing tool rejects weak secrets and accepts a 15+ character passphrase", () => {
  for (const invalid of ["muito-curta", "Biblioteca Atemporal"]) {
    const response = runCli(invalid);
    assert.equal(response.status, 1);
    assert.doesNotMatch(response.stdout, /scrypt:/);
    assert.doesNotMatch(response.stderr, /scrypt:/);
  }
  const password = "Frase exclusiva de teste local 2026";
  const response = runCli(password);
  assert.equal(response.status, 0);
  assert.match(response.stdout.trim(), /^scrypt:16384:8:1:[0-9a-f]{32}:[0-9a-f]{128}$/);
  assert.ok(!response.stdout.includes(password));
});
