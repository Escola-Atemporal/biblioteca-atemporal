import { redirect } from "next/navigation";
import { thematicAccess } from "../../../lib/thematic-access";
import { dbQuery } from "../../../lib/database";
import { THEMATIC_COLLECTION } from "../../../lib/learning-progress";
import Catalogue from "./Catalogue";

export const dynamic="force-dynamic";
export const metadata={title:"Trilhas temáticas | Biblioteca Atemporal"};

export default async function Themes() {
  const access=await thematicAccess();
  if (!access) redirect("/painel?acesso=restrito");
  const rows=await dbQuery<{theme:string;phase:string}>(`SELECT theme,phase FROM biblioteca_thematic_progress
    WHERE collection=$1 AND email=$2 AND completed ORDER BY updated_at DESC`,[THEMATIC_COLLECTION,access.email]);
  return <Catalogue reviewer={access.reviewer} published={access.published} review={access.reviewer && access.items.some(i=>i.theme.number==="01" && !!i.theme.editorial?.guide)} cards={access.items.map(({theme,src,video,book,sources})=>({
    number:theme.number, title:theme.title, audience:theme.audience, wave:theme.wave, src,
    caseTitle:theme.caseTitle, opening:theme.opening,
    search:[...theme.tags,...(access.reviewer?theme.atlas:[]),theme.project,theme.virtue,theme.firstName,theme.secondName,
      theme.metaphor,theme.tool,...(access.reviewer?[video.title,video.credit]:[]),book.title,book.credit,...sources.flatMap(x=>[x.author,x.title])].join(" "),
    done:rows.filter(r=>r.theme===theme.number).map(r=>r.phase)
  }))}/>;
}
