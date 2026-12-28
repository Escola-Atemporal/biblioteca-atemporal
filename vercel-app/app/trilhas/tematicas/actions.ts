"use server";

import { dbQuery } from "../../../lib/database";
import { thematicAccess } from "../../../lib/thematic-access";
import { THEMATIC_COLLECTION, validTheme, validPhase } from "../../../lib/learning-progress";
import { worksheet, validAnswers } from "../../../lib/thematic-worksheets";
import { revalidatePath } from "next/cache";

export async function savePhase(number:string, phase:string, note:string, completed:boolean, revision:number,
  individual:boolean, answers:Record<string,string>) {
  if (typeof number!=="string" || !validTheme(number) || typeof phase!=="string" || !validPhase(phase)
    || typeof note!=="string" || note.length>4000 || note.includes("\0") || typeof individual!=="boolean" || typeof completed!=="boolean"
    || !Number.isSafeInteger(revision) || revision<0) throw new Error("Dados inválidos.");
  const access=await thematicAccess(number);
  if (!access) throw new Error("Acesso restrito.");
  if (!validAnswers(worksheet(access.items[0].theme,phase),answers)) throw new Error("Ficha inválida.");
  const values=[individual,JSON.stringify(answers)];
  const params=[THEMATIC_COLLECTION,access.email,number,phase,note,completed];
  // Avoid overwriting notes from another tab. Revision zero is a new worksheet.
  const rows=revision===0
    ? await dbQuery<{revision:number}>(`INSERT INTO biblioteca_thematic_progress
        (collection,email,theme,phase,note,completed,individual,answers) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb)
        ON CONFLICT DO NOTHING RETURNING revision`, [...params,...values])
    : await dbQuery<{revision:number}>(`UPDATE biblioteca_thematic_progress
        SET note=$5,completed=$6,individual=$8,answers=$9::jsonb,updated_at=now(),revision=revision+1
        WHERE collection=$1 AND email=$2 AND theme=$3 AND phase=$4 AND revision=$7
        RETURNING revision`,[...params,revision,...values]);
  if (!rows.length) return null;
  revalidatePath("/trilhas/tematicas");
  revalidatePath(`/trilhas/tematicas/${number}`);
  revalidatePath("/painel");
  return rows[0].revision;
}
