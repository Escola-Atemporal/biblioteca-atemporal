"use client";

import Link from "next/link";
import { useState } from "react";
import LibraryHeader from "../../components/LibraryHeader";
import { matches } from "../../../lib/thematic-model";
import { THEMATIC_SECTIONS, THEMATIC_PATH, THEMATIC_VIDEOS } from "../../../lib/learning-progress";
import s from "./ritmo.module.css";

type Resource = {title:string; kind:string; anchor:string; time?:number; author?:string; language?:string; url?:string};
type Card = {number:string; title:string; wave:number; audience:string; caseTitle:string;
  video:{title:string;credit:string;source:string;image:string};
  src:string; search:string; levels:string[]; index:Resource[]; opening:string; done:string[]; target:string; individual:boolean};
const allResources=[
  ["presenca","Abertura · 4 min"],["clareira","Clareira · 10 min"],["pratica","Prática · 3 min"],["videos","Vídeo"],["livros","Leitura"],
  ["espectro","Dilemas · 10 min"],["campo","Dinâmicas · 18 min"],["ciclo","Projeto · 12 min"],["horizonte","Impacto · 6 min"]
];
const options=[
  ["wave","Onda",["1","2","3"]],
  ["audience","Público",["Geral","Equipes","Lideranças"]],
  ["progress","Progresso",["A iniciar","Em andamento","Concluída"]]
] as const;

export default function Catalogue({cards,review,reviewer,published,videosOnly}:{
  cards:Card[];review:boolean;reviewer:boolean;published:boolean;videosOnly:boolean;
}) {
  const [query,setQuery]=useState("");
  const [filters,setFilters]=useState<Record<string,string>>({});
  const [anchor,setAnchor]=useState("");
  function path(c:Card) {
    const solo=filters.mode ? filters.mode==="individual" : c.individual;
    return THEMATIC_PATH+"/"+c.number+(solo?"?modo=individual":"");
  }
  const items=cards.filter(c=>{
    const progress=c.done.length===6?"Concluída":c.target?"Em andamento":"A iniciar";
    return (!filters.wave || filters.wave===String(c.wave)) && (!filters.audience || filters.audience===c.audience)
      && (!filters.progress || filters.progress===progress)
      && matches(query,(videosOnly ? [c.number,c.title,c.video.title,c.video.credit] :
        [c.number,c.title,c.caseTitle,c.search,c.opening]).join(" "));
  });
  const [indexOpen,setIndexOpen]=useState(false);
  const entries=items.filter(c=>!filters.level || c.levels.includes(filters.level)).flatMap(c=>c.index.map(entry=>({c,entry})))
    .filter(({entry})=>(!filters.type || filters.type===entry.kind)
      && (!filters.duration || filters.duration===String(entry.time))
      && (!filters.language || filters.language===(entry.url?entry.language:"Português")));
  const indexFilters=[
    ["level","Atuação sugerida",Array.from(new Set(cards.flatMap(c=>c.levels)))],
    ["type","Tipo de recurso",Array.from(new Set(cards.flatMap(c=>c.index.map(x=>x.kind))))],
    ["duration","Tempo de prática",["3","6","10","12","18"]],
    ["language","Idioma",["Português","Inglês"]]
  ] as const;
  const pilot=cards.find(c=>c.number==="01");
  return <main className={s.index}>
    <LibraryHeader current={!videosOnly}><nav aria-label="Biblioteca"><Link href="/painel">Meu painel ↗</Link></nav></LibraryHeader>
    <div className={s.head+" "+(videosOnly?s.videoHead:"")}>
      <div className={s.wrap}>
        <div>
          <span className={s.kicker}>RITMO EA · {reviewer?"CURADORIA":"BIBLIOTECA ATEMPORAL"}</span>
          {videosOnly ? <>
            <h1>Vídeos <em>das trilhas.</em></h1>
            <p>Assista na fonte original e volte à trilha para refletir sobre o que viu.</p>
          </> : <>
            <h1>Trilhas <em>temáticas.</em></h1>
            <p>Encontre uma situação de trabalho e prepare um encontro de uma hora. Você também pode percorrer as seis fases individualmente.</p>
          </>}
          <nav className={s.tabs} aria-label="Acervo temático">
            <Link href={THEMATIC_PATH} aria-current={!videosOnly?"page":undefined}>Trilhas</Link>
            <Link href={THEMATIC_VIDEOS} aria-current={videosOnly?"page":undefined}>Vídeos</Link>
          </nav>
          {!videosOnly && <span className={s.stamp}>{published
            ? (reviewer?"Disponível aos membros · Área de curadoria":"Estudo individual e em grupo")
            : "Em validação pedagógica"}</span>}
          {!videosOnly && pilot && review && <Link className={s.reviewLink} href={THEMATIC_PATH+"/01/validacao"}>Avaliar o piloto ↗</Link>}
        </div>
        {!videosOnly && pilot && <Link className={s.pilot} href={path(pilot)+(pilot.target?"#"+pilot.target:"")}>
          <img src={pilot.src} alt="" width="600" height="380" />
          <div><span>01 &nbsp; / &nbsp; {reviewer?"PILOTO DE COLABORAÇÃO":"COMECE POR AQUI"}</span><strong>{pilot.caseTitle}</strong>
            <span>{pilot.target?"Retomar":reviewer?"Abrir piloto":"Abrir trilha"} ↗</span></div>
        </Link>}
      </div>
    </div>
    <div className={s.wrap}>
      <section aria-label="Explorar temas" className={s.search+" "+(videosOnly?s.videoSearch:"")}>
        <label>{videosOnly?"Pesquisar vídeos":"Pesquisar no acervo"}<input type="search" value={query} onChange={e=>setQuery(e.target.value)}
          placeholder={videosOnly?"Tema, título ou autor":"Tema, princípio, autor ou prática"} /></label>
        {options.map(([key,name,values])=><label key={key}>{name}
          <select value={filters[key]||""} onChange={e=>setFilters({...filters,[key]:e.target.value})}>
            <option value="">Tudo</option>
            {values.map(value=><option key={value} value={value}>{key==="wave"?"Onda "+value:value}</option>)}
          </select></label>)}
        <label>Modalidade<select value={filters.mode||""} onChange={e=>setFilters({...filters,mode:e.target.value})}>
          <option value="">Última salva</option><option value="individual">Individual</option><option value="grupo">Em grupo</option>
        </select></label>
        {!videosOnly && <label>Ir direto ao recurso<select value={anchor} onChange={e=>setAnchor(e.target.value)}>
          <option value="">Trilha completa</option>
          {allResources.map(([key,name])=><option key={key} value={key}>{name}</option>)}
        </select></label>}
      </section>
      <div className={s.result}>
        <span role="status">{items.length} de {cards.length} {videosOnly?"vídeos":"trilhas"}</span>
        <button onClick={()=>{setQuery("");setFilters({});setAnchor("");}}>Limpar filtros</button>
      </div>
      {!videosOnly && <details className={s.details} onToggle={e=>setIndexOpen(e.currentTarget.open)}>
        <summary>Índice de atividades e fontes</summary>
        {indexOpen && <>
          <p>O índice acompanha a busca e as trilhas acima. Os filtros abaixo valem apenas para os recursos. Uma fonte pode aparecer em mais de uma trilha.</p>
          <div className={s.search}>
            {indexFilters.map(([key,label,values])=><label key={key}>{label}
              <select value={filters[key]||""} onChange={e=>setFilters({...filters,[key]:e.target.value})}>
                <option value="">Tudo</option>
                {values.map(v=><option key={v} value={v}>{v}{key==="duration"?" min":""}</option>)}
              </select>
            </label>)}
          </div>
          <div className={s.result}>
            <span role="status">{entries.length} resultados</span>
            <button onClick={()=>setFilters({...filters,type:"",level:"",duration:"",language:""})}>Limpar índice</button>
          </div>
          {entries.length===0 && <p>Experimente combinar outros filtros. As fontes externas não têm duração estimada.</p>}
          <ul className={s.directory}>
            {entries.map(({c,entry:x})=><li key={c.number+(x.url??x.anchor)}>
              <div><span className={s.kicker}>{x.kind} · {x.time?x.time+" min":x.language??"Leitura"}</span>
                <strong>{x.title}</strong>{x.author && <span>{x.author}</span>}
              </div>
              <div>{x.url && <a href={x.url} target="_blank" rel="noreferrer">Consultar a fonte ↗</a>}
                <Link prefetch={false} href={path(c)+"#"+x.anchor}>Trilha {c.number} · {c.title} ↗</Link></div>
            </li>)}
          </ul>
        </>}
      </details>}
      {!items.length && <p>Nenhum tema encontrado. Tente outro termo ou limpe os filtros.</p>}
      <div className={s.grid}>
        {videosOnly ? items.map(c=><article key={c.number} className={s.film}>
          <a className={s.watch} href={c.video.source} target="_blank" rel="noopener noreferrer">
            <div className={s.poster}>
              <img src={c.video.image} alt="" width="480" height="270" loading="lazy"/>
              <span aria-hidden="true"/>
            </div>
            <div className={s.caption}>
              <span className={s.kicker}>Trilha {c.number}</span>
              <h2>{c.video.title}</h2>
              <p>{c.video.credit}</p>
              <strong>Assistir na fonte original <span aria-hidden="true">↗</span></strong>
            </div>
          </a>
          <Link href={path(c)+"#videos"} prefetch={false}>Abrir trilha · {c.title} <span aria-hidden="true">→</span></Link>
        </article>) : items.map(c=>{
          const target=anchor || c.target;
          const label=anchor ? allResources.find(([id])=>id===anchor)?.[1]
            : target ? "Retomar em "+THEMATIC_SECTIONS.find(([id])=>id===target)?.[1] : "Abrir trilha";
          return <Link key={c.number} className={s.tile} prefetch={false}
            href={path(c)+(target?"#"+target:"")}>
            <img width="520" height="200" src={c.src} alt="" loading="lazy" />
            <div>
              <span className={s.kicker}>{c.number} &nbsp; / &nbsp; ONDA {c.wave} · {c.audience}</span>
              <h2>{c.title}</h2>
              <p>{c.opening}</p>
              <small>{path(c).includes("?")?"Estudo individual":"Encontro em grupo"}</small>
              <div className={s.result}><strong>{label} ↗</strong><span>{c.done.length}/6 fases</span></div>
            </div>
          </Link>;
        })}
      </div>
    </div>
  </main>;
}
