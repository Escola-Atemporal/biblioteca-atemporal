import assert from "node:assert/strict";
import test from "node:test";
import { validateNewPassword, MIN_NEW_PASSWORD_LENGTH, MAX_NEW_PASSWORD_LENGTH } from "../lib/password-policy.ts";

test("new single-factor passwords require 15 Unicode code points", () => {
  assert.equal(MIN_NEW_PASSWORD_LENGTH, 15);
  assert.equal(MAX_NEW_PASSWORD_LENGTH, 256);
  assert.equal(validateNewPassword("a".repeat(14)).ok, false);
  assert.equal(validateNewPassword("a".repeat(15)).ok, true);
  assert.equal(validateNewPassword("a".repeat(256)).ok, true);
  assert.equal(validateNewPassword("a".repeat(257)).ok, false);
  assert.equal(validateNewPassword("🐱".repeat(15)).ok, true);
  assert.equal(validateNewPassword("🐱".repeat(14)).ok, false);
});

test("passphrases with spaces, accents and plain alphabetic words are accepted", () => {
  const passphrase = "Liderança com escuta ativa e tempo";
  assert.equal(validateNewPassword(passphrase).ok, true);
  assert.equal(validateNewPassword("palavrasgrandesemnumeros").ok, true);
  const decomposed = "A".repeat(15) + "e\u0301";
  const result = validateNewPassword(decomposed);
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.normalized, decomposed.normalize("NFC"));
});

test("contextual and common passwords are rejected as whole values", () => {
  for (const candidate of ["123456789012345", "password123456789", "Biblioteca Atemporal", "escolaatemporal2026"]) {
    const outcome = validateNewPassword(candidate);
    assert.equal(outcome.ok, false, candidate);
    if (!outcome.ok) assert.equal(outcome.issue, "common");
  }
  // No substring rules: a long, unique sentence may mention the institution.
  assert.equal(validateNewPassword("Minha jornada na Biblioteca Atemporal mudou").ok, true);
});

test("control characters and non-string inputs are rejected", () => {
  assert.equal(validateNewPassword("Palavra\ncom quebra de linha").ok, false);
  assert.equal(validateNewPassword(null).ok, false);
  assert.equal(validateNewPassword(" ").ok, false);
});
