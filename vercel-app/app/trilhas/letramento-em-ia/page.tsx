import { notFound, redirect } from "next/navigation";
import { auth } from "../../../auth";
import { roleForEmailAsync } from "../../../lib/access";
import { permittedEmail, permittedTrail } from "../../../lib/individual-access";
import { getLetramentoIA } from "../../../lib/letramento-ia";
import { can } from "../../../lib/permissions";
import LearningTrail, { TrailSteps } from "../../components/LearningTrail";
import ReflectionQuestionLink from "../../components/ReflectionQuestionLink";
import { TrailBookShelf, TrailVideoGrid } from "../../components/TrailResourceCards";
import { asBook, trailResources } from "../../../data/recursos-letramento-ia";
import Worksheet from "./Worksheet";
import styles from "./trilha.module.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Trilha 07 — Letramento em IA | Biblioteca Atemporal",
  robots: { index: false, follow: false, noarchive: true },
};

export default async function LetramentoIA() {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) redirect("/entrar");
  if (!await permittedTrail(session?.user?.email,"letramento-em-ia")) redirect("/painel?acesso=restrito");
  const role = await roleForEmailAsync(email);
  const editorial = can(role, "drafts:read") && await permittedEmail(email, "drafts:read");
  const course = getLetramentoIA();
  if (!course) notFound();

  const materials = editorial ? course.materials : course.materials.filter(item => item.title.startsWith("Caderno "));
  const { books, videos } = trailResources(course.references, materials);
  const steps = course.lessons.map((lesson, i) => ({
    title: lesson.title, body: lesson.result, action: { id: "encontro-" + (i + 1), label: "Abrir encontro " + (i + 1) },
  }));

  return <LearningTrail number="07" className={styles.page}
    title={<>Letramento <em>em IA.</em></>}
    question="Que evidência você precisa conferir antes de assumir uma decisão?"
    introduction="Em quatro encontros, você vai investigar onde a IA participa do trabalho, conferir uma síntese com as fontes originais e decidir o que cabe delegar."
    picture={{
      src: "https://escolaatemporal.com.br/wp-content/uploads/2026/08/DSC9619-1024x681.jpg",
      width: 1024, height: 681, photograph: true, alt: "Participantes da Escola reunidos em torno de uma atividade de grupo.",
      caption: "EXPERIÊNCIA COLETIVA · ESCOLA ATEMPORAL",
    }}
    facts={[`${course.lessons.length} encontros de 50 min`, "3h20 de formação",
      `${books.length + videos.length} referências de estudo`, "Aplicação após duas semanas"]}
    start={{ id: "encontro-1", label: "Começar a trilha" }}
    resources={{ id: "referencias", label: "Explorar referências" }}
    sections={[
      { id: "investigacao", label: "A investigação" }, { id: "percurso", label: "Percurso" },
      { id: "encontros", label: "Encontros" }, { id: "caderno", label: "Caderno e materiais" },
      { id: "referencias", label: "PDFs e livros" }, ...(videos.length ? [{ id: "videos", label: "Vídeos" }] : []),
      { id: "avaliacao", label: "Avaliação" }, { id: "retorno", label: "Aplicação no trabalho" },
    ]}
    closing={{ title: <>Que decisão você pode <em>sustentar?</em></>, text: course.continuation }}
    credit="Letramento em IA"
  >
    <section id="investigacao" className="learning-section learning-wrap">
      <div className="learning-two-col">
        <div><span className="eyebrow dark">O PONTO DE PARTIDA</span><h2>Da resposta à <em>evidência.</em></h2></div>
        <div className="reading-copy"><p>{course.intro}</p></div>
      </div>
      <div className="learning-quote"><span>PERGUNTA QUE ATRAVESSA A TRILHA</span>
        <p>O que você precisa verificar antes de assinar um texto ou agir com base nele?</p>
      </div>
    </section>
    <TrailSteps title={<>Quatro encontros para <em>formar critérios.</em></>}
      description="Cada encontro propõe uma situação para investigar e uma entrega. Você pode voltar a qualquer etapa para consultar o caso ou rever uma pergunta."
      steps={steps} />

    <section id="encontros" className="learning-section learning-wrap">
      <div className="learning-section-header"><div><span className="eyebrow dark">INVESTIGAÇÃO GUIADA</span>
        <h2>Encontros de <em>aprendizagem.</em></h2></div></div>
      {course.lessons.map((lesson, i) => {
        const id = steps[i].action.id;
        return <article id={id} key={id} className={styles.lesson}>
          <span className={styles.label}>ENCONTRO {String(i + 1).padStart(2, "0")} · 50 MINUTOS</span>
          <h3>{lesson.title}</h3><p>{lesson.reading}</p>
          <div className={styles.case}><h4>Para investigar</h4>
            {lesson.situation.map(line => <p key={line}>{line}</p>)}
          </div>
          <p><strong>Entrega do encontro. </strong>{lesson.result}</p>
          <details><summary>Fazer a atividade</summary>
            <Worksheet id={id} title={lesson.title} questions={lesson.questions} />
          </details>
          <ReflectionQuestionLink trail="letramento-em-ia" question={lesson.questions[0]} />
          {editorial && <details><summary>Consultar o roteiro de facilitação</summary>
            <ol>{lesson.plan.map(step => <li key={step}>{step}</li>)}</ol>
          </details>}
        </article>;
      })}
    </section>

    <section id="caderno" className="learning-section learning-books"><div className="learning-wrap">
      <div className="learning-section-header"><div><span className="eyebrow dark">ACERVO DA ESCOLA</span>
        <h2>Caderno e <em>materiais.</em></h2></div></div>
      {materials.length > 0 && <TrailBookShelf trail="07" books={materials.map(asBook)} title="Materiais dos encontros"
        introduction="Abra o caderno para acompanhar os casos e guardar suas respostas ao longo dos quatro encontros." />}
    </div></section>
    <section id="referencias" className="learning-section learning-books"><div className="learning-wrap">
      <div className="learning-section-header"><div><span className="eyebrow dark">CURADORIA DE FONTES</span>
        <h2>Leituras para <em>aprofundar.</em></h2></div></div>
      {books.length > 0 && <TrailBookShelf trail="07" books={books} title="Livros, PDFs e fontes de estudo"
        introduction="Escolha uma leitura e use as indicações para relacioná-la ao caso do encontro." />}
      {books.length === 0 && videos.length > 0 && <a className="outline" href="#videos">Ver referências em vídeo ↓</a>}
    </div></section>
    {videos.length > 0 && <section id="videos" className="learning-section learning-muted" aria-labelledby="titulo-videos">
      <div className="learning-wrap"><div className="learning-section-header"><div>
        <span className="eyebrow dark">REPERTÓRIO AUDIOVISUAL</span>
        <h2 id="titulo-videos">Vídeos e <em>conversas.</em></h2></div>
        <p>Escolha um vídeo e leve a pergunta-guia para o próximo encontro.</p>
      </div><TrailVideoGrid videos={videos} /></div>
    </section>}
    <section id="avaliacao" className="learning-section learning-muted"><div className="learning-wrap">
      <div className="learning-section-header"><div><span className="eyebrow dark">CRITÉRIOS DE AVALIAÇÃO</span>
        <h2>Como avaliar a <em>aprendizagem.</em></h2></div>
        <p>Atribua de 0 a 2 pontos em cada dimensão e registre o trecho que sustenta a devolutiva.</p>
      </div>
      <ol className="learning-questions">{course.criteria.map((criterion, i) => <li key={criterion}>
        <span>{String(i + 1).padStart(2, "0")}</span><div><p>{criterion}</p></div>
      </li>)}</ol>
    </div></section>
    <section id="retorno" className="learning-section learning-wrap">
      <div className="learning-section-header"><div><span className="eyebrow dark">LEVE PARA A VIDA REAL</span>
        <h2>Duas semanas <em>depois.</em></h2></div></div>
      <div className={styles.panel}><p>{course.followUp}</p>
        <details><summary>Registrar a aplicação no trabalho</summary>
          <Worksheet id="retorno" title="Aplicação no trabalho" questions={course.followQuestions} />
        </details>
      </div>
      {editorial && <div className={"learning-books " + styles.next}><TrailBookShelf trail="07"
        books={course.nextResources.map(asBook)} title="Continuidade do percurso" /></div>}
    </section>
  </LearningTrail>;
}
