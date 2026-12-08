"use server";

import { revalidatePath } from "next/cache";
import { auth } from "../../../auth";
import { permittedTrail } from "../../../lib/individual-access";
import { transaction } from "../../../lib/database";
import { individualLessons, worksheetId } from "../../../lib/individual-study";
import { hasIndividualStudy, SOLO_SECTIONS, resolveTrail } from "../../../lib/learning-progress";
import { roleForEmailAsync } from "../../../lib/access";
import { can } from "../../../lib/permissions";

export async function saveWorksheet(slug: string, step: string, previous: string, content: string) {
  const email = (await auth())?.user?.email?.trim().toLowerCase();
  const trail = resolveTrail(slug);
  const index = SOLO_SECTIONS.findIndex(([id]) => id === step);
  if (!email || !trail || !hasIndividualStudy(trail) || index < 0 ||
    !can(await roleForEmailAsync(email), "tracks:read") || !await permittedTrail(email, slug)) {
    return "Sua sessão ou permissão mudou. Entre novamente para salvar.";
  }
  if (typeof content !== "string" || typeof previous !== "string" || !content.trim() || content.length > 8000)
    return "Escreva de 1 a 8.000 caracteres para salvar.";
  const id = worksheetId(email, slug, step);
  const title = "Estudo individual · " + individualLessons(trail.number)[index].title;
  const saved = await transaction(async client => {
    const result = previous
      ? await client.query(`UPDATE biblioteca_reflection_notes SET content=$4, updated_at=now()
          WHERE id=$1 AND email=$2 AND trail_slug=$3 AND content=$5 RETURNING id`, [id, email, slug, content, previous])
      : await client.query(`INSERT INTO biblioteca_reflection_notes (id,email,trail_slug,title,content)
          VALUES ($1,$2,$3,$4,$5) ON CONFLICT (id) DO NOTHING RETURNING id`, [id, email, slug, title, content]);
    if (!result.rowCount) return false;
    await client.query(`INSERT INTO biblioteca_learning_progress (email,trail_slug,status,section_id)
      VALUES ($1,$2,'em_andamento',$3) ON CONFLICT (email,trail_slug) DO UPDATE
      SET section_id=EXCLUDED.section_id, updated_at=now(),
      status=CASE WHEN biblioteca_learning_progress.status='concluida' THEN 'concluida' ELSE 'em_andamento' END`, [email,slug,step]);
    return true;
  });
  if (!saved) return "O registro mudou em outra página. Guarde uma cópia do seu texto e confira a versão atual no caderno antes de salvar novamente.";
  revalidatePath("/painel");
  revalidatePath("/painel/caderno");
  return null;
}
