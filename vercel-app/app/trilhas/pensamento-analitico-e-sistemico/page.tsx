import { notFound, redirect } from "next/navigation";
import { auth } from "../../../auth";
import { permittedEmail, permittedTrail } from "../../../lib/individual-access";
import { roleForEmailAsync } from "../../../lib/access";
import { can } from "../../../lib/permissions";
import { getGuidedCourse } from "../../../lib/guided-course";
import { studyMaterial } from "../../../data/study-material";
import { books, videos } from "../../../data/recursos-pensamento-sistemico";
import IndividualTrail from "../../components/IndividualTrail";
import GuidedStudySections from "../../components/GuidedStudySections";
import LearningTrail, { TrailSteps } from "../../components/LearningTrail";
import styles from "../../components/guided-study.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Trilha 10 — Pensamento analítico e sistêmico | Biblioteca Atemporal",
  robots: { index: false, follow: false, noarchive: true } };

export default async function PensamentoSistemico({searchParams}: {searchParams: Promise<{modo?: string}>}) {
  const session = await auth();
  const email = session?.user?.email;
  const individual = (await searchParams).modo === "individual";
  if (!email) redirect(individual ? "/entrar?estudo=10" : "/entrar");
  if (!await permittedTrail(session?.user?.email,"pensamento-analitico-e-sistemico")) redirect("/painel?acesso=restrito");
  const editorial = can(await roleForEmailAsync(email), "drafts:read") && await permittedEmail(email, "drafts:read");
  const course = getGuidedCourse(process.env.BIBLIOTECA_PENSAMENTO_SISTEMICO);
  if (!course) notFound();
  const steps = course.lessons.map((lesson, i) => ({ title: lesson.title, body: lesson.result,
    action: { id: "encontro-" + (i + 1), label: "Abrir encontro " + (i + 1) } }));

  const picture = { src: "https://escolaatemporal.com.br/wp-content/uploads/2026/08/DSC9502-1024x681.jpg",
      width: 1024, height: 681, photograph: true, alt: "Facilitadora em conversa com um grupo durante uma formação da Escola Atemporal.",
      caption: "FORMAÇÃO EM GRUPO · ESCOLA ATEMPORAL" };
  const question = "Se a primeira resposta chegou mais cedo, por que a fila continuou crescendo?";
  if (individual) return <IndividualTrail number="10" slug="pensamento-analitico-e-sistemico" title="Pensamento analítico e sistêmico"
    email={email} course={course} question={question} picture={picture} materials={course.materials.map((item, i) => studyMaterial(item, i, true))} books={books}
    booksTitle="Cinco livros para trabalhar com o caso" otherSources={course.references.map((item, i) => studyMaterial(item, i))} videos={videos} />;

  return <LearningTrail number="10" className={styles.page} title={<>Pensamento analítico e <em>sistêmico.</em></>}
    question={question}
    introduction="Uma mensagem confirma o recebimento de um pedido. A pessoa continua esperando a solução. Acompanhe quatro semanas de atendimento para entender o que os dois indicadores revelam."
    picture={picture}
    facts={["4 encontros de 50 min", "3h20 de formação", books.length + " livros", videos.length + " vídeos", "Aplicação após duas semanas"]}
    formatLink={{href: "/trilhas/pensamento-analitico-e-sistemico?modo=individual", label: "Estudar individualmente"}}
    start={{ id: "encontro-1", label: "Começar a trilha" }} resources={{ id: "referencias", label: "Explorar referências" }}
    sections={[{ id: "investigacao", label: "A investigação" }, { id: "percurso", label: "Percurso" },
      { id: "encontros", label: "Encontros" }, { id: "caderno", label: "Caderno e materiais" },
      { id: "referencias", label: "PDFs e livros" }, { id: "videos", label: "Vídeos" },
      { id: "avaliacao", label: "Avaliação" }, { id: "retorno", label: "Aplicação no trabalho" }]}
    closing={{ title: <>Que evidência faria você <em>rever sua decisão?</em></>, text: course.continuation }} credit="Pensamento analítico e sistêmico">
    <section id="investigacao" className="learning-section learning-wrap">
      <div className="learning-two-col"><div><span className="eyebrow dark">O PONTO DE PARTIDA</span>
        <h2>O que o painel <em>realmente mede?</em></h2></div><div className="reading-copy"><p>{course.intro}</p>
        <p>Os dados da fila e das oficinas são fictícios. Guarde sua previsão inicial e volte a ela quando escrever o parecer para a coordenação.</p>
      </div></div>
      <div className="learning-quote"><span>PERGUNTA QUE ATRAVESSA A TRILHA</span><p>Que medida mostra a experiência de quem ainda aguarda uma solução?</p></div>
    </section>
    <TrailSteps title={<>Da primeira hipótese <em>ao parecer.</em></>}
      description="Reconstrua os saldos da fila, explique um possível ciclo, proponha um teste e compare os resultados de duas oficinas." steps={steps} />
    <GuidedStudySections course={course} number="10" slug="pensamento-analitico-e-sistemico" title="Pensamento analítico e sistêmico"
      filePrefix="Pensamento_Analitico_e_Sistemico" materials={course.materials.map((item, i) => studyMaterial(item, i, true))} editorial={editorial}
      editorialMaterials={editorial ? course.nextResources.map((item, i) => studyMaterial(item, i)) : []}
      books={books} booksTitle="Cinco livros para trabalhar com o caso" otherSources={course.references.map((item, i) => studyMaterial(item, i))} videos={videos} />
  </LearningTrail>;
}
