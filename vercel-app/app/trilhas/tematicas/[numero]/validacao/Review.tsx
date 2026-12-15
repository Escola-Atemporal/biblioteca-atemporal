"use client";
import {useEffect,useState} from "react";
import {THEMATIC_SECTIONS} from "../../../../../lib/learning-progress";
import s from "./review.module.css";

const stages=THEMATIC_SECTIONS.map(([,label])=>label);
const criteria=[
  "Vocabulário e tom adequados à Escola",
  "Profundidade e limites das evidências",
  "Proteção de quem discorda e liberdade de participação",
  "Aplicação na rotina e revisão em 7 e 30 dias"
];
const options=["Por avaliar","Atende","Ajustar","Preciso de evidência"];
const tests=["Ainda não testado","Preparou sem apoio","Precisou de orientação","Não conseguiu preparar"];
const verdicts=["Parecer pendente","Recomendo usar o modelo","Recomendo ajustes e novo teste","Recomendo rever o modelo"];
const fields=[
  ["preparo","Tempo de preparo em minutos"],
  ["teste","Resultado do preparo independente"],
  ["duvidas","Em que momento faltou uma instrução? Qual foi a dúvida?"],
  ["ajuste","Que mudança faria antes de aplicar o modelo a outras trilhas?"],
  ["parecer","Recomendação pedagógica"]
] as const;

export default function Review({title,version}:{title:string;version:string}) {
  const [values,setValues]=useState<Record<string,string>>({});
  const change=(key:string,value:string)=>setValues(prev=>({...prev,[key]:value}));
  const filled=[...stages,...criteria].filter(k=>values[k] && values[k]!==options[0]).length;
  const dirty=Object.keys(values).length>0;
  useEffect(()=>{
    if(!dirty) return;
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true;};
    window.addEventListener("beforeunload",warn);
    return ()=>window.removeEventListener("beforeunload",warn);
  },[dirty]);
  function selection(key:string,label:string,choices:string[]) {
    return <label key={key}><span>{label}</span>
      <select value={values[key]??choices[0]} onChange={e=>change(key,e.target.value)}>
        {choices.map(option=><option key={option}>{option}</option>)}
      </select>
      <span className={s.paper}>{values[key]??choices[0]}</span>
    </label>;
  }
  function download(){
    const lines=["Biblioteca Atemporal · Piloto 01 · v"+version+" · Uso restrito",title,
      "Ficha de avaliação · "+new Date().toLocaleDateString("pt-BR"),"A recomendação não publica o conteúdo.","",
      ...fields.slice(0,2).map(([k,label])=>label+" — "+(values[k]||(k==="teste"?tests[0]:"—"))),"",
      ...[...stages,...criteria].map(k=>k+" — "+(values[k]||options[0])),"",
      ...fields.slice(2).map(([k,label])=>label+"\n"+(values[k]||(k==="parecer"?verdicts[0]:"—"))+"\n")];
    const a=document.createElement("a");
    const url=URL.createObjectURL(new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"}));
    a.href=url;a.download="Avaliacao_piloto_01_v"+version+".txt";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  return <section className={s.sheet} id="avaliacao">
    <div className={s.body}>
      <span className={s.eyebrow}>Avaliação pedagógica · v{version} · Uso restrito</span>
      <h2>O encontro ficou claro para quem vai conduzir?</h2>
      <p>Peça a uma pessoa autorizada que não participou da curadoria para preparar o encontro apenas com as fichas. Cronometre o preparo. Ouça como ela explicaria o dilema, conduziria a prática e acompanharia o acordo.</p>
      <p className={s.notice}>Preencha sem nomes ou dados pessoais. As respostas ficam nesta aba até você sair. Baixe a ficha antes de fechar. Nada é enviado. O acesso e a publicação das trilhas permanecem inalterados.</p>
      <div className={s.grid}>
        <label><span>{fields[0][1]}</span>
          <input type="text" inputMode="numeric" maxLength={4} placeholder="Ex. 25" value={values.preparo??""}
            onChange={e=>change("preparo",e.target.value.replace(/[^0-9]/g,""))}/>
          <span className={s.paper}>{values.preparo||"_______"}</span>
        </label>
        {selection("teste",fields[1][1],tests)}
      </div>
      <h3>Clareza por fase</h3>
      <p>Confira se é possível explicar a atividade, o tempo e o resultado esperado.</p>
      <div className={s.grid}>{stages.map(k=>selection(k,k,options))}</div>
      <h3>Critérios da direção pedagógica</h3>
      <div className={s.grid}>{criteria.map(k=>selection(k,k,options))}</div>
      {fields.slice(2,4).map(([key,label])=><label className={s.full} key={key}><span>{label}</span>
        <textarea maxLength={1500} rows={3} value={values[key]??""} onChange={e=>change(key,e.target.value)}/>
        <span className={s.paper}>{values[key]}</span>
      </label>)}
      <div className={s.full}>{selection("parecer",fields[4][1],verdicts)}</div>
      <p role="status">{filled} de {stages.length+criteria.length} critérios avaliados</p>
      <div className={s.buttons}>
        <button onClick={download}>Baixar avaliação (.txt) ↓</button>
        <button onClick={()=>window.print()}>Imprimir ou salvar em PDF</button>
      </div>
    </div>
  </section>;
}
