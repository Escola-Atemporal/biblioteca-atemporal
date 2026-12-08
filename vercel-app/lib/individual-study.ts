import "server-only";
import { createHash } from "node:crypto";
import { databaseConfigured, dbQuery } from "./database";

export type IndividualLesson = {
  title: string; outcome: string; case: string[]; tasks: string[];
  hint: string; feedback: string[]; check: string;
};

export function individualLessons(number: string): IndividualLesson[] {
  const raw = process.env["BIBLIOTECA_ESTUDO_INDIVIDUAL_" + number] ?? process.env.BIBLIOTECA_ESTUDO_INDIVIDUAL;
  if (!raw) throw new Error("O estudo individual não foi configurado.");
  const items: unknown = JSON.parse(raw)[number];
  const text = (s: unknown) => typeof s === "string" && s.trim().length > 0;
  if (!Array.isArray(items) || items.length !== 5 || !items.every(item =>
    item && [item.title, item.outcome, item.hint, item.check].every(text) &&
    [item.case, item.tasks, item.feedback].every(lines => Array.isArray(lines) && lines.length && lines.every(text))
  )) throw new Error("Conteúdo individual incompleto.");
  return items;
}

// Stable, account-scoped identifiers allow a participant to reopen a worksheet in the existing notebook.
export function worksheetId(email: string, slug: string, step: string) {
  const namespace = Buffer.from("6ba7b8119dad11d180b400c04fd430c8", "hex");
  const bytes = createHash("sha1").update(namespace).update(["biblioteca/individual", email, slug, step].join("\0")).digest();
  bytes[6] = (bytes[6] & 15) | 80;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = bytes.subarray(0, 16).toString("hex");
  return [hex.slice(0,8), hex.slice(8,12), hex.slice(12,16), hex.slice(16,20), hex.slice(20)].join("-");
}

export async function readWorksheets(email: string, slug: string, steps: string[]) {
  if (!databaseConfigured) return null;
  const ids = steps.map(step => worksheetId(email, slug, step));
  try {
    const rows = await dbQuery<{id: string; content: string}>(
      "SELECT id,content FROM biblioteca_reflection_notes WHERE email=$1 AND trail_slug=$2 AND id=ANY($3::uuid[])",
      [email, slug, ids]);
    return ids.map(id => rows.find(row => row.id === id)?.content ?? "");
  } catch {
    return null;
  }
}
