import Link from "next/link";
import LearningTrail, {TrailSteps} from "../../components/LearningTrail";
import {TrailVideoGrid,TrailBookShelf} from "../../components/TrailResourceCards";
import {THEMATIC_SECTIONS as phases, THEMATIC_PATH, resumeTheme, type PhaseRecord} from "../../../lib/learning-progress";
import type {Theme,Source} from "../../../lib/thematic-model";
import { worksheet } from "../../../lib/thematic-worksheets";
import Journal from "./Journal";
import VideoCheck from "./VideoCheck";
import s from "./ritmo.module.css";

type Asset={title:string;credit:string;source:string;image:string;download?:string};
type Props={
  reviewer:boolean;published:boolean;
  sample:{question:string;example:string;guide:string}; questions:string[];
  theme:Theme;src:string;alt:string;video:Asset;book:Asset;sources:Source[];
  parent:{slug:string;title:string}; individual:boolean;records:PhaseRecord[];
  lessons:{key:string;title:string}[];version:string;date:string;atlasUrl:string;
};

export default function Journey({reviewer,published,sample,questions,theme:t,src,alt,video,book,sources,parent,individual,records,lessons,version,date,atlasUrl}:Props) {
  const {done,target}=resumeTheme(records);
  const start=target || "presenca";
  const lab=t.lab;
  const steps=[t.opening,t.probe,t.dilemma,t.debrief,t.project,t.impact];
  const prompts=[t.recall,t.probe,"Escreva sua decisão, o princípio que a orienta e o custo que você aceita assumir.",
    t.debrief,"Desenhe seu projeto. Que ação fará, quando, com qual apoio e qual evidência vai conferir em sete dias?",
    t.tool.startsWith("Carta")?"Escreva para quem vai receber essa mudança. O que espera que essa pessoa perceba daqui a 30 dias?":
    "Registre o efeito esperado em você, em outra pessoa e no sistema. Que consequência inesperada vai monitorar?"];
  const pilot=t.number==="01";
  const ed=t.editorial;
  const sections=phases.map(([id,label])=>({id,label}));
  const activities=[
    <div key="p">
      {lab && <aside className={s.exercise}><span className={s.kicker}>Cena de abertura · ficção</span>
        <p>{lab.scene}</p>
        {!individual && <p>Combine o direito de passar a vez. Usem o caso fictício e preservem a privacidade. Na sala, ofereça cartões sem nome. A distância, deixe a câmera opcional e permita escrever em privado.</p>}
      </aside>}
      <div className={s.pair}>
      <article><h3>{individual?"Um minuto de chegada":"Abra a conversa"}</h3>
        <p>{individual?"Use o caso fictício como ponto de partida. Descreva o que observou e como responderia. Reserve um minuto sem interrupções.":
          "Apresente a Escola e conte em um minuto por que o tema importa para você. Convide cada pessoa a lembrar uma cena sem nomes. Dê um minuto de silêncio e dois para uma partilha voluntária."}</p>
        <a href="https://escolaatemporal.com.br/hub-de-desenvolvimento-humano/nossa-metodologia/" target="_blank" rel="noreferrer">Conhecer a metodologia da Escola ↗</a>
      </article>
      <article><h3>{t.recall}</h3><p>{t.sentence}</p><small>Frase de abertura · Escola Atemporal</small></article>
      </div>
    </div>,
    <div key="c">
      <p className={s.lead}>{t.metaphor}</p>
      {lab && <p>{lab.focus}</p>}
      <div className={s.pair}>
        {sources.map(x=><article key={x.url}><span className={s.kicker}>{x.kind}{x.language && " · "+x.language}</span>
          <h3>{x.title}</h3><strong>{x.author}</strong><p>{x.guide}</p>
          <a href={x.url} target="_blank" rel="noreferrer">Consultar a fonte ↗</a></article>)}
      </div>
      <p id={ed?undefined:"pratica"}>Que parte dessa leitura se aplica ao seu contexto e qual exigiria uma verificação local?</p>
      {ed && <aside id="pratica" className={s.exercise}>
        <span className={s.kicker}>Prática de 3 min · dentro da Clareira</span>
        <h3>Experimente com o caso</h3><p>{ed.exercise}</p>
      </aside>}
      <section id="videos" className={s.media}><h3>Vídeo da trilha</h3>
        <TrailVideoGrid videos={[{title:video.title,creator:video.credit,image:video.image,href:video.source,
          observation:"Assista na fonte original. Identifique uma ideia que ajude a explicar o caso desta trilha.",
          question:t.probe}]}/>
        {reviewer && <aside aria-label="Curadoria do vídeo">
          <h4>Referência para a curadoria</h4>
          <p>O encontro pode ser conduzido sem exibição. {ed?.policy || "Confirme as permissões de uso antes de exibir ou compartilhar."}{" "}
            {ed?.licenseUrl && <a href={ed.licenseUrl} target="_blank" rel="noreferrer">Consultar as condições ↗</a>}</p>
          {ed?.watch && <p>{ed.watch}</p>}
          <p>{ed?.cue?"Ponto de consulta provisório em "+ed.cue.marker+" ("+ed.cue.origin+"). Confira a marca na edição original.":"Minutagem pendente de conferência na gravação original."}</p>
          {ed?.cue && <p><a href={ed.cue.url} target="_blank" rel="noreferrer">Conferir a origem da marca de {ed.cue.marker} ↗</a></p>}
          {ed?.alternative && <div className={s.exercise}>
            <span className={s.kicker}>Outra edição · consulta restrita</span>
            <p><a href={ed.alternative.url} target="_blank" rel="noreferrer">{ed.alternative.title} ↗</a></p>
            <p>{ed.alternative.note}</p>
          </div>}
          <VideoCheck key={t.number} number={t.number} version={version}
            original={{title:video.title,url:video.source}} alternative={ed?.alternative}/>
        </aside>}
      </section>
      <section id="livros" className="learning-books">
        <TrailBookShelf title="Leitura complementar" trail={t.number} introduction="Para aprofundar depois do encontro. Consulte as condições de uso na fonte."
          books={[{titulo:book.title,autor:book.credit,tom:"violet",capa:t.tags[0],tipo:"Acervo da Biblioteca",
            resumo:"Procure uma passagem que ajude a entender a decisão em “"+t.caseTitle+"”.",
            direitos:reviewer?ed?.bookNote:undefined,pergunta:t.dilemma,urlFonte:book.source,
            urlDownload:book.download,acaoFonte:book.download?"Ver registro da publicação":"Acessar na fonte"}]}/>
      </section>
      <details className={s.details}><summary>{reviewer?"Conexões com o Atlas e a Biblioteca":"Continue na Biblioteca"}</summary>
        {reviewer && <><p>Princípios sugeridos para conferência no Atlas original</p>
        <p>{t.atlas.join(" · ")}</p><a href={atlasUrl} target="_blank" rel="noreferrer">Consultar o Atlas no Drive ↗</a>
        {lab && <>
          <p>Para preparar as fases, confira a pergunta em R, a origem em E, a falta e o excesso em P e Q, a prática em S e a aplicação em organizações em O.</p>
          <ul>{lab.atlas.map((a,i)=><li key={i}>
            <a href={atlasUrl.split("#")[0]+"#range=B"+a.row} target="_blank" rel="noreferrer">{a.name} · linha {a.row} ↗</a>
            {" · "}{a.chapter}{a.near?" · aproximação editorial para “"+t.atlas[i]+"”":""}
            {a.also.length>0?" · conferir também a linha "+a.also.join(", "):""}
          </li>)}</ul>
        </>}
        <p>O Drive verifica seu acesso ao documento.</p></>}
        <Link href={"/trilhas/"+parent.slug}>Retomar o estudo de {parent.title} ↗</Link>
        {lessons.length>0 && <><h3>Formação institucional</h3>{lessons.map(l=>
          <p key={l.key}><Link href={"/trilhas/knowledge-transfer?aula="+l.key+"#leitura"}>{l.title} ↗</Link></p>)}</>}
      </details>
    </div>,
    <div key="e">
      <div className={s.spectrum}><span>{t.low}</span><strong>{t.virtue}</strong><span>{t.high}</span></div>
      <p>O que cada extremo tenta proteger? Justifique a escolha que a situação pede.</p>
      <article><span className={s.kicker}>CASO FICTÍCIO</span><h3>{t.caseTitle}</h3><p>{t.situation}</p>
        <ol><li>{t.dilemma}</li><li>{t.second}</li></ol>
        {lab && <aside className={s.exercise}><span className={s.kicker}>Segundo dilema</span><p>{lab.turn}</p></aside>}
        {pilot && <details className={s.details}><summary>Uma fala possível para o ensaio</summary>
          <p>{sample.example}</p>
          <p>{sample.guide}</p></details>}
      </article>
    </div>,
    <div key="f">
      {lab && <><h3>Ao final do ensaio</h3><p>{lab.product}</p></>}
      <p>{individual && lab?"Use a ficha abaixo ou uma folha de papel. Registre sua primeira tentativa antes de revê-la.":individual?"Use o caso fictício como material. Faça duas leituras em primeira pessoa, uma de cada lado da decisão. Marque como hipótese o que só a outra pessoa poderia confirmar.":
        "Use papel e caneta ou um quadro digital sem nomes. Reserve oito minutos para as duplas e dez para a síntese do grupo. A participação é voluntária e cada pessoa pode passar a vez."}</p>
      <div className={s.pair}>
        <article><span className={s.kicker}>{individual?"PRIMEIRA LEITURA":"DUPLAS"} · 8 MIN</span>
          <h3>{t.firstName}</h3><p>{individual?lab?.solo1??"Leia a cena do ponto de vista de quem precisa decidir. Escreva duas respostas possíveis e o que cada uma protege.":t.firstTask}</p>
          <strong>{t.dilemma}</strong></article>
        <article><span className={s.kicker}>{individual?"SEGUNDA LEITURA":"GRUPO"} · 10 MIN</span>
          <h3>{t.secondName}</h3><p>{individual?lab?.solo2??"Agora assuma o lugar de quem vive a consequência. Escreva uma objeção à sua primeira resposta e refaça a decisão.":t.secondTask}</p>
          <strong>{t.second}</strong></article>
      </div>
      <p>{individual?"Compare as versões. O que você precisa perguntar antes de agir?":"Na síntese, reúna uma descoberta por dupla, uma divergência ainda aberta e um próximo passo. On-line, recolha as ideias pelo chat sem identificar terceiros."}</p>
    </div>,
    <div key="i">
      {lab && <><h3>Ciclo Virtuoso</h3>
        <ol className={s.chain}>
          <li>Identificar crenças, emoções e princípios</li><li>Fazer uma escolha virtuosa</li><li>Repetir até formar um hábito</li>
          <li>Observar o efeito nas relações</li><li>Cultivar o bem comum</li><li>Avaliar resultados e legado</li>
        </ol></>}
      <div className={s.pair}>
      <article><span className={s.kicker}>PROJETO DE SETE DIAS</span><h3>{t.project}</h3>
        <p>{t.habit}</p><p>Escolha a primeira oportunidade de praticar. Repita a ação quando o mesmo sinal surgir e guarde um exemplo concreto.</p></article>
      <article><span className={s.kicker}>REVISÃO EM UMA SEMANA</span><h3>{t.measure}</h3>
        <p>Compare com a semana anterior. Registre o que mudou, o que ainda não sabe e uma decisão para o próximo ciclo.</p>{lab && <strong>{lab.outcome}</strong>}</article>
      </div>
    </div>,
    <div key="h"><h3>{t.tool}</h3><p>{t.risk}</p>
      <div className={s.matrix}><div><strong>Em mim</strong><p>Que escolha quero repetir?</p></div>
        <div><strong>No outro</strong><p>De quem preciso ouvir o efeito?</p></div>
        <div><strong>No sistema</strong><p>O que vou rever em 30 dias?</p></div></div>
      {reviewer && pilot && !ed?.guide && <details className={s.details}><summary>Como testar o piloto com outra pessoa</summary>
        <p>Convide uma pessoa autorizada que não participou da curadoria para preparar o encontro com estas fichas. Peça que explique o dilema, ensaie o convite à discordância e defina uma evidência de acompanhamento.</p>
        <p>Registre o tempo de preparo, as instruções que geraram dúvidas e uma mudança necessária antes de levar o modelo às demais trilhas.</p>
      </details>}
      <p className={s.meta}>Ficha {t.number} · v{version} · {date.split("-").reverse().join("/")} · Os links remetem às fontes originais.
        {reviewer && " A minutagem e as permissões de uso dos vídeos seguem em revisão."}</p>
    </div>
  ];
  return <LearningTrail number={t.number} className={s.journey} collection={{href:THEMATIC_PATH,name:"Trilhas temáticas",count:19}}
    title={t.title} question={pilot?sample.question:t.dilemma}
    introduction={t.situation} picture={{src,alt,caption:t.caseTitle,width:760,height:460,photograph:true}}
    facts={[published?"Ritmo EA · 6 fases":"Onda "+t.wave+" · Em validação",individual?"Estudo individual":"Encontro de 60 min",t.audience,done.length+" de 6 fases concluídas"]}
    start={{id:start,label:target?"Retomar":done.length===6?"Revisitar":"Começar"}}
    resources={{id:"percurso",label:"Ver percurso"}}
    media={{id:"videos",label:"Vídeo da trilha"}}
    formatLink={{href:THEMATIC_PATH+"/"+t.number+(individual?"":"?modo=individual"),label:individual?"Preparar encontro":"Estudar individualmente"}}
    sections={sections} closing={{title:t.impact,text:"Na próxima revisão, retome o registro da fase Ciclo e compare a intenção com o efeito observado."}}
    credit="Ritmo EA">
    {reviewer && pilot && ed?.guide && <div className={s.reviewBar}>
      <div className={s.wrap}>
        <strong>Teste de facilitação · 60 min</strong>
        <Link href={THEMATIC_PATH+"/01/validacao"}>Abrir roteiro e ficha de avaliação ↗</Link>
      </div>
    </div>}
    <TrailSteps eyebrow="RITMO EA" title="Seis fases" description={individual?"Avance no seu tempo. Salve cada registro antes de sair.":"Os tempos são sugestões para a facilitação. As leituras podem ser feitas antes do encontro."}
      steps={phases.map(([id,label,description,time])=>({title:label,body:description+" · "+time+" min",action:{id,label:done.includes(id)?"Rever fase ✓":"Abrir fase"}}))}/>
    {phases.map(([id,label,description,time],i)=><section id={id} key={id} className={s.phase}>
      <div className={s.wrap}>
        <span className={s.kicker}>0{i+1} / {label} · {description} · {time} min</span><h2>{steps[i]}</h2>
        <p className={s.guide}>Pergunta Atemporal · {questions[i]}</p>
        {!individual && ed?.guide && <details className={s.details}>
          <summary>Como conduzir esta fase em {time} minutos</summary>
          <p>{ed.guide[i].script}</p>{reviewer && <><strong>O que observar</strong><p>{ed.guide[i].evidence}</p></>}
        </details>}
        {activities[i]}
        <Journal key={t.number+id} number={t.number} phase={id} label={label} prompt={prompts[i]}
          individual={individual} sheet={worksheet(t,id)} answer={id==="campo"?lab?.answer:undefined}
          initial={records.find(r=>r.phase===id)} next={sections[i+1]?.id}/>
      </div>
    </section>)}
  </LearningTrail>;
}
