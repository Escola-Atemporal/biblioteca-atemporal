"use server";

import { dbQuery } from "../../../lib/database";
import { thematicAccess } from "../../../lib/thematic-access";
import { THEMATIC_COLLECTION, validTheme, validPhase } from "../../../lib/learning-progress";
import { revalidatePath } from "next/cache";

export async function savePhase(number:string, phase:string, note:string, completed:boolean, revision:number) {
  if (typeof number!=="string" || !validTheme(number) || typeof phase!=="string" || !validPhase(phase)
    || typeof note!=="string" || note.length>4000 || typeof completed!=="boolean"
    || !Number.isSafeInteger(revision) || revision<0) throw new Error("Dados inválidos.");
  const access=await thematicAccess(number);
  if (!access) throw new Error("Acesso restrito.");
  const params=[THEMATIC_COLLECTION,access.email,number,phase,note,completed];
  // Avoid overwriting notes from another tab. Revision zero is a new worksheet.
  const rows=revision===0
    ? await dbQuery<{revision:number}>(`INSERT INTO biblioteca_thematic_progress
        (collection,email,theme,phase,note,completed) VALUES ($1,$2,$3,$4,$5,$6)
        ON CONFLICT DO NOTHING RETURNING revision`, params)
    : await dbQuery<{revision:number}>(`UPDATE biblioteca_thematic_progress
        SET note=$5,completed=$6,updated_at=now(),revision=revision+1
        WHERE collection=$1 AND email=$2 AND theme=$3 AND phase=$4 AND revision=$7
        RETURNING revision`,[...params,revision]);
  if (!rows.length) return null;
  revalidatePath("/trilhas/tematicas");
  return rows[0].revision;
}
