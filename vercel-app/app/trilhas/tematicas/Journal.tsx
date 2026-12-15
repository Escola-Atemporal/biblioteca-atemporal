"use client";
import {useEffect,useState} from "react";
import {FIELD_LIMIT, type Sheet} from "../../../lib/thematic-worksheets";
import {savePhase} from "./actions";
import type {PhaseRecord} from "../../../lib/learning-progress";
import s from "./ritmo.module.css";

export default function Journal({number,phase,label,prompt,initial,next,individual,sheet,answer}:{
  number:string;phase:string;label:string;prompt:string;initial?:PhaseRecord;next?:string;
  individual:boolean;sheet?:Sheet;answer?:string;
}) {
  const [note,setNote]=useState(initial?.note??"");
  const [answers,setAnswers]=useState<Record<string,string>>(initial?.answers??{});
  const [stored,setStored]=useState(initial);
  const [onPaper,setOnPaper]=useState(false);
  const written=!!note.trim() || Object.values(answers).some(value=>value.trim().length>0);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const changed=(stored?.note??"")!==note ||
    sheet?.fields.some(({id})=>(stored?.answers[id]??"")!==(answers[id]??""));
  const newMode=stored && stored.individual!==individual;
  useEffect(()=>{
    if(!changed)return;
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true;};
    window.addEventListener("beforeunload",warn);
    return ()=>window.removeEventListener("beforeunload",warn);
  },[changed]);
  async function persist(completed:boolean) {
    if(busy)return;
    setBusy(true);setMessage("");
    try {
      const revision=await savePhase(number,phase,note,completed,stored?.revision??0,individual,answers);
      if(!revision) {
        setMessage("A ficha mudou em outra aba. Baixe sua versão antes de recarregar.");
        return;
      }
      setStored({note,completed,revision,phase,individual,answers});
      setMessage(completed?"Fase concluída e anotação salva.":"Registro salvo. Fase em andamento.");
    } catch {setMessage("Não foi possível salvar. Baixe sua anotação antes de sair e confira o acesso.");}
    finally {setBusy(false);}
  }
  function download() {
    const content=["Biblioteca Atemporal · "+number+" · "+label,individual?"Estudo individual":"Encontro em grupo",
      ...(sheet?[sheet.title,...sheet.fields.flatMap(({id,label})=>[label,answers[id]||"________________"])] : []),
      prompt,note].join("\n\n");
    const url=URL.createObjectURL(new Blob([content],{type:"text/plain;charset=utf-8"}));
    const a=document.createElement("a");
    a.href=url;a.download="Trilha_"+number+"_"+phase+".txt";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  const status=busy?"Salvando…":message || (changed?"Há alterações por salvar.":
    newMode?"Salve para retomar nesta modalidade.":stored?.completed?"Fase concluída.":"");
  return <div className={s.journal}>
    {sheet && <fieldset className={s.worksheet}>
      <legend>{sheet.title}</legend>
      <p>Preencha o que fizer sentido. Salve antes de sair. Os dois modos usam a mesma ficha da sua conta. Evite nomes e dados sensíveis.</p>
      <div className={phase==="espectro"?s.choices:s.fields}>
        {sheet.fields.map(({id,label})=><label key={id}>{label}
          <textarea readOnly={busy} rows={3} maxLength={FIELD_LIMIT} value={answers[id]??""} name={id}
            onChange={e=>{setAnswers({...answers,[id]:e.target.value});setMessage("");}}/>
        </label>)}
      </div>
    </fieldset>}
    {answer && !written && <div className={s.attempt}>
      <strong>Antes da resolução</strong>
      <p>Registre sua tentativa na ficha ou confirme que fez o exercício fora da tela. Você pode conferir a resposta sem salvar.</p>
      <label><input type="checkbox" checked={onPaper} onChange={e=>setOnPaper(e.target.checked)}/> Já fiz a tentativa no papel ou com o grupo</label>
    </div>}
    {answer && (written || onPaper) && <details className={s.details}>
      <summary>Conferir a resolução depois da tentativa</summary><p>{answer}</p>
    </details>}
    <label><span className={s.kicker}>MEU REGISTRO · {label}{stored?.completed?" ✓":""}</span>
      <strong>{prompt}</strong>
      <textarea readOnly={busy} rows={3} placeholder="Anotação opcional. Evite nomes e dados sensíveis." maxLength={4000}
        value={note} onChange={e=>{setNote(e.target.value);setMessage("");}}/>
    </label>
    <div className={s.actions}>
      <button disabled={busy} onClick={()=>persist(!stored?.completed)}>{stored?.completed?"Reabrir fase":"Concluir fase"}</button>
      <button disabled={busy||(!changed&&!newMode)} onClick={()=>persist(!!stored?.completed)}>{sheet?"Salvar ficha":"Salvar anotação"}</button>
      <button onClick={download}>Baixar ficha ↓</button>
      {next && <a href={"#"+next}>Próxima fase ↓</a>}
    </div>
    <span role="status">{status}</span>
  </div>;
}
