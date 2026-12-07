/** Password issuance policy for the Escola Atemporal (single-factor credentials).
 * Only NEW passwords are checked here. Existing hashes remain valid until
 * the user resets their password; never enforce this on password sign-in.
 *
 * Reference: NIST SP 800-63B-4, sec. 3.1.1.2 (July 2025).
 * The offline list is deliberately short. A reviewed breached-password
 * blocklist is still required for complete NIST alignment.
 */
export const MIN_NEW_PASSWORD_LENGTH = 15;
export const MAX_NEW_PASSWORD_LENGTH = 256;

export type PasswordIssue = "length" | "unusable" | "common";
export type PasswordDecision =
  | { ok: true; normalized: string }
  | { ok: false; issue: PasswordIssue; message: string };

const commonOrContextual = new Set([
  "123456789012345", "12345678901234567890", "password123456789",
  "password1234567890", "passwordpassword", "qwertyuiopasdfgh",
  "senha1234567890", "senha123456789012345",
  "bibliotecaatemporal", "escolaatemporal2026",
  "biblioteca atemporal", "escola atemporal",
  "minhasenha123456", "administrador1234",
]);

/** Count Unicode code points, not UTF-16 code units, and keep passphrases intact. */
export function validateNewPassword(candidate: unknown): PasswordDecision {
  if (typeof candidate !== "string") {
    return { ok: false, issue: "unusable", message: "Informe uma senha válida." };
  }
  const normalized = candidate.normalize("NFC");
  const count = [...normalized].length;
  if (count < MIN_NEW_PASSWORD_LENGTH || count > MAX_NEW_PASSWORD_LENGTH) {
    return {
      ok: false, issue: "length",
      message: "Use uma senha de 15 a 256 caracteres. Frases longas e espaços são permitidos.",
    };
  }
  if (/[\u0000-\u001F\u007F]/u.test(normalized)) {
    return { ok: false, issue: "unusable", message: "Remova caracteres de controle da senha." };
  }
  if (commonOrContextual.has(normalized.trim().toLowerCase())) {
    return {
      ok: false, issue: "common",
      message: "Esta senha é muito comum ou previsível. Escolha uma frase diferente.",
    };
  }
  return { ok: true, normalized };
}
