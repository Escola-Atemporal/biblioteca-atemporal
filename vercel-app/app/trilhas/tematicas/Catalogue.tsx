"use client";

import Link from "next/link";
import { useState } from "react";
import BrandLogo from "../../components/BrandLogo";
import { matches } from "../../../lib/thematic-model";
import { THEMATIC_SECTIONS, THEMATIC_PATH, resumePhase } from "../../../lib/learning-progress";
import s from "./ritmo.module.css";

type Card = {number:string; title:string; wave:number; audience:string; caseTitle:string;
  src:string; search:string; opening:string; done:string[]};
const allResources=[
  ["presenca","Abertura · 4 min"],["clareira","Clareira · 10 min"],["pratica","Prática · 3 min"],["videos","Vídeo · curadoria"],["livros","Leitura"],
  ["espectro","Dilemas · 10 min"],["campo","Dinâmicas · 18 min"],["ciclo","Projeto · 12 min"],["horizonte","Impacto · 6 min"]
];
const options=[
  ["wave","Onda",["1","2","3"]],
  ["audience","Público",["Geral","Equipes","Lideranças"]],
  ["progress","Progresso",["A iniciar","Em andamento","Concluída"]]
] as const;

export default function Catalogue({cards,review,reviewer,published}:{
  cards:Card[];review:boolean;reviewer:boolean;published:boolean;
}) {
  const resources=allResources.filter(([id])=>reviewer || id!=="videos");
  const [query,setQuery]=useState("");
  const [filters,setFilters]=useState<Record<string,string>>({});
  const [anchor,setAnchor]=useState("");
  const items=cards.filter(c=>{
    const progress=c.done.length===6?"Concluída":c.done.length?"Em andamento":"A iniciar";
    return (!filters.wave || filters.wave===String(c.wave)) && (!filters.audience || filters.audience===c.audience)
      && (!filters.progress || filters.progress===progress)
      && matches(query,[c.number,c.title,c.caseTitle,c.search,c.opening].join(" "));
  });
  const pilot=cards.find(c=>c.number==="01");
  return <main className={s.index}>
    <header className="topbar"><BrandLogo/><nav aria-label="Biblioteca"><Link href="/painel">Meu painel ↗</Link></nav></header>
    <div className={s.head}>
      <div className={s.wrap}>
        <div>
          <span className={s.kicker}>RITMO EA · {reviewer?"CURADORIA":"BIBLIOTECA ATEMPORAL"}</span>
          <h1>Trilhas <em>temáticas.</em></h1>
          <p>Encontre uma situação de trabalho e prepare um encontro de uma hora. Você também pode percorrer as seis fases individualmente.</p>
          <span className={s.stamp}>{published
            ? (reviewer?"Disponível aos membros · Área de curadoria":"Estudo individual e em grupo")
            : "Em validação pedagógica"}</span>
          {pilot && review && <Link className={s.reviewLink} href={THEMATIC_PATH+"/01/validacao"}>Avaliar o piloto ↗</Link>}
        </div>
        {pilot && <Link className={s.pilot} href={THEMATIC_PATH+"/01"}>
          <img src={pilot.src} alt="" width="600" height="380" />
          <div><span>01 &nbsp; / &nbsp; {reviewer?"PILOTO DE COLABORAÇÃO":"COMECE POR AQUI"}</span><strong>{pilot.caseTitle}</strong>
            <span>{reviewer?"Abrir piloto":"Abrir trilha"} ↗</span></div>
        </Link>}
      </div>
    </div>
    <div className={s.wrap}>
      <section aria-label="Explorar temas" className={s.search}>
        <label>Pesquisar no acervo<input type="search" value={query} onChange={e=>setQuery(e.target.value)}
          placeholder="Tema, princípio, autor ou prática" /></label>
        {options.map(([key,name,values])=><label key={key}>{name}
          <select value={filters[key]||""} onChange={e=>setFilters({...filters,[key]:e.target.value})}>
            <option value="">Tudo</option>
            {values.map(value=><option key={value} value={value}>{key==="wave"?"Onda "+value:value}</option>)}
          </select></label>)}
        <label>Ir direto ao recurso<select value={anchor} onChange={e=>setAnchor(e.target.value)}>
          <option value="">Trilha completa</option>
          {resources.map(([key,name])=><option key={key} value={key}>{name}</option>)}
        </select></label>
      </section>
      <div className={s.result}>
        <span role="status">{items.length} de {cards.length} trilhas</span>
        <button onClick={()=>{setQuery("");setFilters({});setAnchor("");}}>Limpar filtros</button>
      </div>
      {!items.length && <p>Nenhum tema encontrado. Tente outro termo ou limpe os filtros.</p>}
      <div className={s.grid}>
        {items.map(c=>{
          const target=anchor || (c.done.length && c.done.length<6 ? resumePhase(c.done) : "");
          const label=anchor ? resources.find(([id])=>id===anchor)?.[1]
            : target ? "Retomar em "+THEMATIC_SECTIONS.find(([id])=>id===target)?.[1] : "Abrir trilha";
          return <Link key={c.number} className={s.tile} prefetch={false}
            href={THEMATIC_PATH+"/"+c.number+(target?"#"+target:"")}>
            <img width="520" height="200" src={c.src} alt="" loading="lazy" />
            <div>
              <span className={s.kicker}>{c.number} &nbsp; / &nbsp; ONDA {c.wave} · {c.audience}</span>
              <h2>{c.title}</h2>
              <p>{c.opening}</p>
              <div className={s.result}><strong>{label} ↗</strong><span>{c.done.length}/6 fases</span></div>
            </div>
          </Link>;
        })}
      </div>
    </div>
  </main>;
}
