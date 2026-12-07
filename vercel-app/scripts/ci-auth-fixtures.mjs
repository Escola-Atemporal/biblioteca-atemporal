/**
 * Isolated synthetic accounts for CI only. Nothing in this file is a real user.
 * Output is consumed by a disposable localhost Next.js instance without a DB.
 */
import { randomBytes, scryptSync } from "node:crypto";

const password = "Synthetic-CI-Only-Password-2026!";
const accounts = [
  { email: "ci-admin@example.test", role: "administrador", name: "Admin Ficticio" },
  { email: "ci-curador@example.test", role: "curador", name: "Curador Ficticio" },
  { email: "ci-membro@example.test", role: "experiencialista", name: "Membro Ficticio" },
];
const credentials = accounts.map((account) => {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return {
    ...account,
    passwordHash: `scrypt:16384:8:1:${salt.toString("hex")}:${hash.toString("hex")}`,
  };
});
process.stdout.write(JSON.stringify(credentials));
