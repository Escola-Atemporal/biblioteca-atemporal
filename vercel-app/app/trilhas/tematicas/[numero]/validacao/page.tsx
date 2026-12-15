import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import BrandLogo from "../../../../components/BrandLogo";
import {thematicAccess} from "../../../../../lib/thematic-access";
import {THEMATIC_PATH, THEMATIC_SECTIONS} from "../../../../../lib/learning-progress";
import Review from "./Review";
import s from "./review.module.css";

export const dynamic="force-dynamic";
export const metadata={title:"Avaliação do piloto | Biblioteca Atemporal",robots:{index:false,follow:false}};

export default async function Pilot({params}:{params:Promise<{numero:string}>}) {
  const {numero}=await params;
  if(numero!=="01") notFound();
  const access=await thematicAccess(numero);
  if(!access?.reviewer) redirect("/painel?acesso=restrito");
  const {theme:t,sources}=access.items[0];
  const ed=t.editorial;
  if(!ed?.guide) notFound();
  const guide=ed.guide;
  const base=THEMATIC_PATH+"/"+t.number;
  const minutes=THEMATIC_SECTIONS.reduce((total,phase)=>total+phase[3],0);
  const clock=(n:number)=>String(n).padStart(2,"0");
  return <main className={s.page}>
    <header className="topbar"><BrandLogo/><nav aria-label="Biblioteca"><Link href={base} target="_blank" rel="noopener">Abrir trilha ↗</Link></nav></header>
    <article className={s.sheet}>
      <div className={s.intro}>
        <span className={s.eyebrow}>Ritmo EA · Piloto {t.number} · v{access.version} · Uso restrito</span>
        <h1>{t.title}</h1>
        <p>{access.sample.question}</p>
        <nav aria-label="Atalhos do piloto"><a href="#avaliacao">Preencher avaliação ↓</a>
          <Link href={base} target="_blank" rel="noopener">Consultar fichas em outra aba ↗</Link></nav>
      </div>
      <div className={s.body}>
        <h2>Roteiro de {minutes} minutos</h2>
        <p>Use papel, caneta e um relógio. A participação é voluntária. Trabalhe apenas com o caso fictício e preserve o direito de passar a vez. Dispense a exibição de vídeos.</p>
        <div className={s.scene}><h3>{t.caseTitle}</h3><p>{t.situation}</p><strong>{t.dilemma}</strong></div>
        {THEMATIC_SECTIONS.map(([id,label,,time],i)=>{
          const start=THEMATIC_SECTIONS.slice(0,i).reduce((n,p)=>n+p[3],0);
          return <div key={id} className={s.stage}>
            <div><span className={s.eyebrow}>{clock(start)}–{clock(start+time)} min</span>
              <h3><Link href={base+"#"+id} target="_blank" rel="noopener">{label} <span aria-hidden="true">↗</span></Link></h3></div>
            <div><p>{guide[i].script}</p><p><strong>Observe</strong> · {guide[i].evidence}</p></div>
          </div>;
        })}
        <div className={s.support}>
          <h3>Apoio para a Clareira</h3>
          <p><strong>{sources[0].author}</strong> · {sources[0].guide}</p>
          <p>{ed.exercise}</p>
        </div>
      </div>
    </article>
    <Review title={t.title} version={access.version}/>
  </main>;
}
