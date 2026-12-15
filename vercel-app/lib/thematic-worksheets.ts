import type { Theme } from "./thematic-model.ts";

export type Sheet = {title:string; fields:{id:string;label:string}[]};
export const FIELD_LIMIT=800;
export function worksheet(t:Theme,phase:string):Sheet|undefined {
  const lab=t.lab;
  if (!lab) return;
  function sheet(title:string, entries:[string,string][]):Sheet {
    return {title,fields:entries.map(([id,label])=>({id,label}))};
  }
  switch (phase) {
    case "espectro": return sheet("Meu espectro de escolhas",[
      ["low","Falta · "+t.low],["virtue","Virtude em ação · "+t.virtue],["high","Excesso · "+t.high],
      ["choice","Qual é o custo da primeira decisão?"],
      ["change","O que muda na segunda situação e quem arca com o custo?"]
    ]);
    case "campo": return sheet("Meu ensaio",[
      ["first",t.firstName+" · primeira tentativa"],["second",t.secondName+" · revisão"],
      ["result",lab.product]
    ]);
    case "ciclo": return sheet("Meu plano de sete dias",[
      ["origin","Qual princípio, crença ou emoção influencia a escolha?"],
      ["choice","Como transformar "+t.virtue.toLowerCase()+" em uma ação concreta?"],
      ["trigger","Que sinal vai iniciar a prática?"],
      ["frequency","Quando e com que frequência vou repetir a ação?"],
      ["support","De quem preciso de apoio e como vou pedi-lo?"],
      ["culture","Que acordo ajuda o grupo a sustentar o hábito?"],
      ["baseline","Qual era a situação na semana anterior?"],
      ["review","Em sete dias · "+lab.outcome]
    ]);
    case "horizonte": return sheet(t.tool,[
      ...lab.fields.map((label,i):[string,string]=>["part"+(i+1),label]),
      ["impact","Em 30 dias · "+lab.impact]
    ]);
  }
}

export function validAnswers(sheet:Sheet|undefined,answers:unknown):answers is Record<string,string> {
  if (!answers || typeof answers!=="object" || Array.isArray(answers)) return false;
  const keys=new Set(sheet?.fields.map(f=>f.id));
  return Object.entries(answers).every(([k,v])=>keys.has(k) && typeof v==="string" &&
    !v.includes("\0") && v.length<=FIELD_LIMIT);
}
