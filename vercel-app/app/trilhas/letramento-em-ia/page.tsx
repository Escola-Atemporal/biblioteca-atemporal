import TrailNavigation from "../../components/TrailNavigation";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "../../../auth";
import { roleForEmailAsync } from "../../../lib/access";
import { permittedEmail, permittedTrail } from "../../../lib/individual-access";
import { getLetramentoIA, type Reading } from "../../../lib/letramento-ia";
import { can } from "../../../lib/permissions";
import ReflectionQuestionLink from "../../components/ReflectionQuestionLink";
import BrandLogo from "../../components/BrandLogo";
import Worksheet from "./Worksheet";
import styles from "./trilha.module.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Trilha 07 — Letramento em IA | Biblioteca Atemporal",
  robots: { index: false, follow: false, noarchive: true },
};

function Sources({ items }: { items: Reading[] }) {
  return <ul className={styles.sources}>{items.map(item =>
    <li key={item.url}><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title} ↗</a>
      <p>{item.description}</p>
    </li>)}</ul>;
}

export default async function LetramentoIA() {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) redirect("/entrar");
  if (!await permittedTrail(session?.user?.email,"letramento-em-ia")) redirect("/painel?acesso=restrito");
  const role = await roleForEmailAsync(email);
  const editorial = can(role, "drafts:read") && await permittedEmail(email, "drafts:read");
  const course = getLetramentoIA();
  if (!course) notFound();

  return <main className={"learning-page referencia-trilha01 " + styles.page} id="topo">
    <a href="#encontros" className="skip-to-content">Ir para os encontros</a>
    <header className="topbar">
      <BrandLogo /><nav aria-label="Navegação da Biblioteca"><Link href="/#trilhas">Todas as trilhas</Link><Link href="/painel">Meu painel ↗</Link></nav>
    </header>
    <section className="learning-hero">
      <div className="learning-wrap">
        <div className="learning-hero-copy">
          <span className="eyebrow">Trilha 07 · 3h20</span>
          <h1>Letramento <em>em IA.</em></h1>
          <p className="learning-lead">Que evidência você precisa conferir antes de assumir uma decisão?</p>
          <div className="learning-hero-links"><a className="primary" href="#encontro-1">Começar a trilha ↓</a></div>
        </div>
        <aside className={styles.overview} aria-label="Percurso de estudo"><h2>Quatro encontros</h2>
          <ol>{course.lessons.map((lesson, i) => <li key={lesson.title}><a href={"#encontro-" + (i + 1)}>{lesson.title}</a></li>)}</ol>
        </aside>
      </div>
    </section>
    <TrailNavigation className="learning-nav" label="Nesta trilha" sections={[
        { id: "encontros", label: "Encontros" },
        { id: "caderno", label: "Caderno e materiais" },
        { id: "referencias", label: "Fontes e livros" },
        { id: "avaliacao", label: "Avaliação" },
        { id: "retorno", label: "Aplicação no trabalho" }
      ]} />
    <section className="learning-section learning-wrap" id="encontros">
      <div className="learning-two-col"><div><h2>Encontros de <em>aprendizagem.</em></h2></div><div className="reading-copy"><p>{course.intro}</p></div></div>
      {course.lessons.map((lesson, index) => {
        const id = "encontro-" + (index + 1);
        return <article key={id} id={id} className={styles.lesson}>
          <span className={styles.label}>Encontro {index + 1} · 50 minutos</span>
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
    <section className="learning-section learning-wrap" id="caderno">
      <div className="learning-section-header"><h2>Caderno e materiais</h2></div><Sources items={editorial ? course.materials : course.materials.filter(item => item.title.startsWith("Caderno "))} />
    </section>
    <section className="learning-section learning-wrap" id="referencias">
      <div className="learning-section-header"><h2>Fontes, livros e vídeos</h2></div><Sources items={course.references} />
    </section>
    <section className="learning-section learning-wrap" id="avaliacao">
      <div className="learning-section-header"><h2>Como avaliar a aprendizagem</h2></div>
      <div className={styles.panel}><p>Atribua de 0 a 2 pontos em cada dimensão e registre o trecho que sustenta a devolutiva.</p>
        <ul>{course.criteria.map(item => <li key={item}>{item}</li>)}</ul>
      </div>
    </section>
    <section className="learning-section learning-wrap" id="retorno">
      <div className="learning-section-header"><h2>Duas semanas depois</h2></div>
      <div className={styles.panel}><p>{course.followUp}</p>
        <details><summary>Registrar a aplicação no trabalho</summary>
          <Worksheet id="retorno" title="Aplicação no trabalho" questions={course.followQuestions} />
        </details>
        <h3>Continuidade do percurso</h3><p>{course.continuation}</p>{editorial && <Sources items={course.nextResources} />}
      </div>
    </section>
    <footer><Link href="/painel">Voltar ao painel</Link><a href="#topo">Topo ↑</a></footer>
  </main>;
}
