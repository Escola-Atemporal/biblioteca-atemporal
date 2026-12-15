import { redirect } from "next/navigation";
import { thematicAccess } from "../../../lib/thematic-access";
import { dbQuery } from "../../../lib/database";
import { THEMATIC_COLLECTION, resumeTheme } from "../../../lib/learning-progress";
import Catalogue from "./Catalogue";

export const dynamic="force-dynamic";
export const metadata={title:"Trilhas temáticas | Biblioteca Atemporal"};

export default async function Themes({searchParams}:{searchParams:Promise<{recurso?:string}>}) {
  const {recurso}=await searchParams;
  const access=await thematicAccess();
  if (!access) redirect("/painel?acesso=restrito");
  const rows=await dbQuery<{theme:string;phase:string;individual:boolean;completed:boolean}>(`SELECT theme,phase,individual,completed FROM biblioteca_thematic_progress
    WHERE collection=$1 AND email=$2 ORDER BY updated_at DESC,phase`,[THEMATIC_COLLECTION,access.email]);
  return <Catalogue videosOnly={recurso==="videos"} reviewer={access.reviewer} published={access.published} review={access.reviewer && access.items.some(i=>i.theme.number==="01" && !!i.theme.editorial?.guide)} cards={access.items.map(({theme,src,video,book,sources})=>({
    number:theme.number, title:theme.title, audience:theme.audience, wave:theme.wave, src,
    caseTitle:theme.caseTitle, opening:theme.opening,
    video:{title:video.title,credit:video.credit,image:video.image,source:video.source},
    search:[...theme.tags,...(access.reviewer?theme.atlas:[]),theme.project,theme.virtue,theme.firstName,theme.secondName,
      theme.metaphor,theme.tool,video.title,video.credit,book.title,book.credit,...sources.flatMap(x=>[x.author,x.title])].join(" "),
    levels:theme.lab?.levels??[],
    index:[
      {title:theme.caseTitle,kind:"Dilema",time:10,anchor:"espectro"},
      {title:theme.firstName+" e "+theme.secondName,kind:"Dinâmicas",time:18,anchor:"campo"},
      {title:theme.project,kind:"Projeto",time:12,anchor:"ciclo"},
      {title:theme.tool,kind:"Ferramenta",time:6,anchor:"horizonte"},
      ...(theme.editorial?[{title:theme.caseTitle,kind:"Prática",time:3,anchor:"pratica"}]:[]),
      ...sources.map(x=>({title:x.title,kind:"Fonte",author:x.author,language:x.language,url:x.url,anchor:"clareira"}))
    ],
    ...resumeTheme(rows.filter(r=>r.theme===theme.number))
  }))}/>;
}
