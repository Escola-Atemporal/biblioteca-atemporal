import { notFound, redirect } from "next/navigation";
import { thematicAccess } from "../../../../lib/thematic-access";
import { dbQuery } from "../../../../lib/database";
import { validTheme, THEMATIC_COLLECTION, type PhaseRecord } from "../../../../lib/learning-progress";
import Journey from "../Journey";

export const dynamic="force-dynamic";
export const metadata={title:"Ritmo EA | Biblioteca Atemporal"};

export default async function ThemePage({params,searchParams}:{
  params:Promise<{numero:string}>;searchParams:Promise<{modo?:string}>;
}) {
  const {numero}=await params;
  if (!validTheme(numero)) notFound();
  const access=await thematicAccess(numero);
  if (!access) redirect("/painel?acesso=restrito");
  const data=access.items[0];
  const records=await dbQuery<PhaseRecord>(`SELECT phase, note, completed, revision, individual, answers
    FROM biblioteca_thematic_progress WHERE collection=$1 AND email=$2 AND theme=$3 ORDER BY updated_at DESC,phase`,
    [THEMATIC_COLLECTION,access.email,numero]);
  const lessons=access.role!=="administrador"?[]:await dbQuery<{key:string;title:string}>(
    `SELECT module_no::text||'-'||lesson_no::text AS key, title FROM biblioteca_institutional_lessons
     WHERE published AND module_no::text||'-'||lesson_no::text=ANY($1::text[]) ORDER BY module_no,lesson_no`,
    [data.theme.lessons]);
  return <Journey {...data} reviewer={access.reviewer} published={access.published} questions={access.questions} sample={access.sample} individual={(await searchParams).modo==="individual"} records={records}
    lessons={lessons} version={access.version} date={access.reviewDate} atlasUrl={access.atlasUrl}/>;
}
