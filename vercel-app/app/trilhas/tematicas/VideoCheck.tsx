"use client";
import {useEffect,useState} from "react";
import s from "./ritmo.module.css";

type Edition={title:string;url:string};
const time=/^\d{1,3}:[0-5]\d$/;
function seconds(stamp:string){
  const [minutes,rest]=stamp.split(":").map(Number);
  return minutes*60+rest;
}

export default function VideoCheck({number,version,original,alternative}:{
  number:string;version:string;original:Edition;alternative?:Edition;
}) {
  const [index,setIndex]=useState(0);
  const [start,setStart]=useState("");
  const [end,setEnd]=useState("");
  const [purpose,setPurpose]=useState("");
  const [rights,setRights]=useState("");
  const [saved,setSaved]=useState(false);
  const edition=index===1 && alternative?alternative:original;
  const dirty=!!(start||end||purpose||rights);
  const invalid=!!(start||end) && (!time.test(start)||!time.test(end)||seconds(end)<=seconds(start));
  useEffect(()=>{
    if(!dirty || saved) return;
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true;};
    window.addEventListener("beforeunload",warn);
    return ()=>window.removeEventListener("beforeunload",warn);
  },[dirty,saved]);
  function download(){
    if(invalid)return;
    const report=[
      "Biblioteca Atemporal · Curadoria audiovisual · "+number+" · v"+version,
      "Uso restrito · "+new Date().toLocaleDateString("pt-BR"),
      edition.title,edition.url,
      "Trecho observado",start?start+" a "+end:"Pendente",
      "Relação com o exercício",purpose.trim()||"Pendente",
      "Condições de uso e referência da autorização",rights.trim()||"Pendentes",
      "Registro de conferência. Não altera a exibição nem as permissões da Biblioteca."
    ].join("\n\n");
    const url=URL.createObjectURL(new Blob([report],{type:"text/plain;charset=utf-8"}));
    const link=document.createElement("a");
    link.href=url;link.download="Conferencia_"+number+"_edicao_"+(index+1)+".txt";
    link.click();setSaved(true);
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  return <details className={s.details}>
    <summary>Registrar a conferência do vídeo</summary>
    <p>Use o relógio da edição assistida. Se as permissões estiverem pendentes, mantenha a prática escrita. A ficha fica só nesta aba. Baixe antes de sair. Nenhuma resposta altera a publicação.</p>
    <div className={s.videoForm} onChange={()=>setSaved(false)}>
      {alternative && <label>Edição conferida
        <select value={index} disabled={dirty&&!saved} onChange={e=>{
          setIndex(Number(e.target.value));setStart("");setEnd("");setPurpose("");setRights("");setSaved(false);
        }}>
          <option value="0">Referência principal</option><option value="1">Outra edição</option>
        </select>
        {dirty&&!saved && <small>Baixe a ficha atual antes de trocar de edição.</small>}
      </label>}
      <a href={edition.url} target="_blank" rel="noreferrer">Abrir {edition.title} ↗</a>
      <div className={s.fields}>
        <label>Início (min:seg)<input placeholder="00:00" value={start} maxLength={6} onChange={e=>setStart(e.target.value)}/></label>
        <label>Fim (min:seg)<input placeholder="00:00" value={end} maxLength={6} onChange={e=>setEnd(e.target.value)}/></label>
      </div>
      <label>Como o trecho ajuda a discutir o caso?
        <textarea rows={2} value={purpose} maxLength={1200} onChange={e=>setPurpose(e.target.value)}/></label>
      <label>Condição de uso e referência da autorização, se houver
        <textarea rows={2} value={rights} maxLength={1200} onChange={e=>setRights(e.target.value)}/></label>
      <div role="status">{invalid?"Preencha início e fim em minutos e segundos. O fim deve vir depois do início.":saved?"Ficha preparada para download.":""}</div>
      <div className={s.actions}><button type="button" onClick={download} disabled={invalid}>Baixar conferência (.txt)</button></div>
    </div>
  </details>;
}
