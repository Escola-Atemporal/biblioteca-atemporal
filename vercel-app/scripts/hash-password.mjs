#!/usr/bin/env node
/**
 * Gera hash scrypt para contas autorizadas da Biblioteca.
 * Lê a senha exclusivamente de STDIN, sem armazená-la em código ou logs.
 * Exemplo POSIX:
 *   read -rs -p "Senha: " BIB_SENHA; echo
 *   printf '%s' "$BIB_SENHA" | node scripts/hash-password.mjs
 *   unset BIB_SENHA
 */
import { randomBytes, scryptSync } from "node:crypto";

const chunks = [];
for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk));
const password = Buffer.concat(chunks).toString("utf8").replace(/[\r\n]+$/, "");

// This operator-facing CLI mirrors the issuance policy in lib/password-policy.ts.
// Existing account hashes do not require rotation just because these rules changed.
const normalized = password.normalize("NFC");
const blocked = new Set([
  "123456789012345", "12345678901234567890", "password123456789",
  "password1234567890", "passwordpassword", "qwertyuiopasdfgh",
  "senha1234567890", "senha123456789012345",
  "bibliotecaatemporal", "escolaatemporal2026",
  "biblioteca atemporal", "escola atemporal",
  "minhasenha123456", "administrador1234",
]);
const count = [...normalized].length;
if (count < 15 || count > 256 || /[\\u0000-\\u001F\\u007F]/u.test(normalized)
  || blocked.has(normalized.trim().toLowerCase())) {
  process.stderr.write("Escolha uma senha diferente de 15 a 256 caracteres, sem sequências previsíveis.\\n");
  process.exit(1);
}
const salt = randomBytes(16);
const hash = scryptSync(normalized, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
process.stdout.write(`scrypt:16384:8:1:${salt.toString("hex")}:${hash.toString("hex")}\n`);
