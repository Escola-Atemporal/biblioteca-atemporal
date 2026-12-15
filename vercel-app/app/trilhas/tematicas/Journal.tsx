"use client";
import {useState} from "react";
import {savePhase} from "./actions";
import type {PhaseRecord} from "../../../lib/learning-progress";
import s from "./ritmo.module.css";

export default function Journal({number,phase,label,prompt,initial,next}:{
  number:string;phase:string;label:string;prompt:string;initial?:PhaseRecord;next?:string;
}) {
  const [note,setNote]=useState(initial?.note??"");
  const [stored,setStored]=useState(initial);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const changed=(stored?.note??"")!==note;
  async function persist(completed:boolean) {
    if(busy)return;
    setBusy(true);setMessage("");
    try {
      const revision=await savePhase(number,phase,note,completed,stored?.revision??0);
      if(!revision) {
        setMessage("A ficha mudou em outra aba. Baixe sua versão antes de recarregar.");
        return;
      }
      setStored({note,completed,revision,phase});
      setMessage(completed?"Fase concluída e anotação salva.":"Registro salvo. Fase em andamento.");
    } catch {setMessage("Não foi possível salvar. Baixe sua anotação antes de sair e confira o acesso.");}
    finally {setBusy(false);}
  }
  function download() {
    const url=URL.createObjectURL(new Blob(["Biblioteca Atemporal · "+number+" · "+label+"\n\n"+prompt+"\n\n"+note],{type:"text/plain;charset=utf-8"}));
    const a=document.createElement("a");
    a.href=url;a.download="Trilha_"+number+"_"+phase+".txt";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  return <div className={s.journal}>
    <label><span className={s.kicker}>MEU REGISTRO · {label}{stored?.completed?" ✓":""}</span>
      <strong>{prompt}</strong>
      <textarea rows={3} placeholder="Anotação opcional. Evite nomes e dados sensíveis." maxLength={4000}
        value={note} onChange={e=>{setNote(e.target.value);setMessage("");}}/>
    </label>
    <div className={s.actions}>
      <button disabled={busy} onClick={()=>persist(!stored?.completed)}>{stored?.completed?"Reabrir fase":"Concluir fase"}</button>
      <button disabled={busy||!changed} onClick={()=>persist(!!stored?.completed)}>Salvar anotação</button>
      <button onClick={download}>Baixar ficha ↓</button>
      {next && <a href={"#"+next}>Próxima fase ↓</a>}
    </div>
    <span role="status">{busy?"Salvando…":message || (changed?"Há alterações por salvar.":stored?.completed?"Fase concluída.":"")}</span>
  </div>;
}
