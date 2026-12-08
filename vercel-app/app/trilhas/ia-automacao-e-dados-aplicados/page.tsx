import { notFound, redirect } from "next/navigation";
import { auth } from "../../../auth";
import { permittedEmail, permittedTrail } from "../../../lib/individual-access";
import { roleForEmailAsync } from "../../../lib/access";
import { can } from "../../../lib/permissions";
import { getGuidedCourse } from "../../../lib/guided-course";
import { studyMaterial } from "../../../data/study-material";
import { books, videos } from "../../../data/recursos-ia-automacao";
import IndividualTrail from "../../components/IndividualTrail";
import GuidedStudySections from "../../components/GuidedStudySections";
import LearningTrail, { TrailSteps } from "../../components/LearningTrail";
import styles from "../../components/guided-study.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Trilha 08 — IA, automação e dados aplicados | Biblioteca Atemporal",
  robots: { index: false, follow: false, noarchive: true } };

export default async function IAAutomacao({searchParams}: {searchParams: Promise<{modo?: string}>}) {
  const session = await auth();
  const email = session?.user?.email;
  const individual = (await searchParams).modo === "individual";
  if (!email) redirect(individual ? "/entrar?estudo=08" : "/entrar");
  if (!await permittedTrail(session?.user?.email,"ia-automacao-e-dados-aplicados")) redirect("/painel?acesso=restrito");
  const editorial = can(await roleForEmailAsync(email), "drafts:read") && await permittedEmail(email, "drafts:read");
  const course = getGuidedCourse(process.env.BIBLIOTECA_IA_AUTOMACAO);
  if (!course) notFound();
  const steps = course.lessons.map((lesson, i) => ({ title: lesson.title, body: lesson.result,
    action: { id: "encontro-" + (i + 1), label: "Abrir encontro " + (i + 1) } }));

  const picture = { src: "https://escolaatemporal.com.br/wp-content/uploads/2026/08/DSC9502-1024x681.jpg",
      width: 1024, height: 681, photograph: true, alt: "Facilitadora em conversa com um grupo durante uma formação da Escola Atemporal.",
      caption: "FORMAÇÃO EM GRUPO · ESCOLA ATEMPORAL" };
  const question = "Se a triagem ficou mais rápida, como saber se quem pediu ajuda foi atendido?";
  if (individual) return <IndividualTrail number="08" slug="ia-automacao-e-dados-aplicados" title="IA, automação e dados aplicados"
    email={email} course={course} question={question} picture={picture} materials={course.materials.map((item, i) => studyMaterial(item, i, true))} books={books}
    booksTitle="Cinco livros para trabalhar com o caso" otherSources={course.references.map((item, i) => studyMaterial(item, i))} videos={videos} />;

  return <LearningTrail number="08" className={styles.page} title={<>IA, automação e <em>dados aplicados.</em></>}
    question={question}
    introduction="Acompanhe uma fila de pedidos da Biblioteca, teste as sugestões de IA e decida se o piloto deve avançar."
    picture={picture}
    facts={["4 encontros de 50 min", "3h20 de formação", books.length + " livros", videos.length + " vídeos", "Aplicação após duas semanas"]}
    formatLink={{href: "/trilhas/ia-automacao-e-dados-aplicados?modo=individual", label: "Estudar individualmente"}}
    start={{ id: "encontro-1", label: "Começar a trilha" }} resources={{ id: "referencias", label: "Explorar referências" }}
    sections={[{ id: "investigacao", label: "A investigação" }, { id: "percurso", label: "Percurso" },
      { id: "encontros", label: "Encontros" }, { id: "caderno", label: "Caderno e materiais" },
      { id: "referencias", label: "PDFs e livros" }, { id: "videos", label: "Vídeos" },
      { id: "avaliacao", label: "Avaliação" }, { id: "retorno", label: "Aplicação no trabalho" }]}
    closing={{ title: <>Quem pode <em>rever a decisão?</em></>, text: course.continuation }} credit="IA, automação e dados aplicados">
    <section id="investigacao" className="learning-section learning-wrap">
      <div className="learning-two-col"><div><span className="eyebrow dark">O PONTO DE PARTIDA</span>
        <h2>Da fila ao <em>resultado.</em></h2></div><div className="reading-copy"><p>{course.intro}</p>
        <p>Os pedidos e tempos do exercício são simulados. A tarefa é emitir um parecer com evidências de tempo, qualidade e consequência de um erro.</p>
      </div></div>
      <div className="learning-quote"><span>PERGUNTA QUE ATRAVESSA A TRILHA</span><p>O que precisa acontecer para que um pedido possa ser considerado resolvido?</p></div>
    </section>
    <TrailSteps title={<>Quatro encontros para <em>avaliar um piloto.</em></>}
      description="Desenhe o fluxo, registre sua própria classificação, avalie o resultado e leve o método para uma segunda fila." steps={steps} />
    <GuidedStudySections course={course} number="08" slug="ia-automacao-e-dados-aplicados" title="IA, automação e dados aplicados"
      filePrefix="IA_Automacao_e_Dados" materials={course.materials.map((item, i) => studyMaterial(item, i, true))} editorial={editorial}
      editorialMaterials={editorial ? course.nextResources.map((item, i) => studyMaterial(item, i)) : []}
      books={books} booksTitle="Cinco livros para trabalhar com o caso" otherSources={course.references.map((item, i) => studyMaterial(item, i))} videos={videos} />
  </LearningTrail>;
}
