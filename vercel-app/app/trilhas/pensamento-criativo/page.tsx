import { notFound, redirect } from "next/navigation";
import { auth } from "../../../auth";
import { permittedEmail, permittedTrail } from "../../../lib/individual-access";
import { roleForEmailAsync } from "../../../lib/access";
import { can } from "../../../lib/permissions";
import { getGuidedCourse } from "../../../lib/guided-course";
import { studyMaterial } from "../../../data/study-material";
import { books, videos } from "../../../data/recursos-pensamento-criativo";
import IndividualTrail from "../../components/IndividualTrail";
import GuidedStudySections from "../../components/GuidedStudySections";
import LearningTrail, { TrailSteps } from "../../components/LearningTrail";
import styles from "../../components/guided-study.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Trilha 11 — Pensamento criativo | Biblioteca Atemporal",
  robots: { index: false, follow: false, noarchive: true } };

export default async function PensamentoCriativo({searchParams}: {searchParams: Promise<{modo?: string}>}) {
  const session = await auth();
  const email = session?.user?.email;
  const individual = (await searchParams).modo === "individual";
  if (!email) redirect(individual ? "/entrar?estudo=11" : "/entrar");
  if (!await permittedTrail(session?.user?.email,"pensamento-criativo")) redirect("/painel?acesso=restrito");
  const editorial = can(await roleForEmailAsync(email), "drafts:read") && await permittedEmail(email, "drafts:read");
  const course = getGuidedCourse(process.env.BIBLIOTECA_PENSAMENTO_CRIATIVO);
  if (!course) notFound();
  const steps = course.lessons.map((lesson, i) => ({ title: lesson.title, body: lesson.result,
    action: { id: "encontro-" + (i + 1), label: "Abrir encontro " + (i + 1) } }));

  const picture = { src: "https://escolaatemporal.com.br/wp-content/uploads/2026/08/DSC9502-1024x681.jpg",
      width: 1024, height: 681, photograph: true, alt: "Facilitadora em conversa com um grupo durante uma formação da Escola Atemporal.",
      caption: "FORMAÇÃO EM GRUPO · ESCOLA ATEMPORAL" };
  const question = "Depois de ler sobre escuta, o que você pode experimentar na próxima reunião?";
  if (individual) return <IndividualTrail number="11" slug="pensamento-criativo" title="Pensamento criativo"
    email={email} course={course} question={question} picture={picture} materials={course.materials.map((item, i) => studyMaterial(item, i, true))} books={books}
    booksTitle="Cinco livros para trabalhar com o caso" otherSources={course.references.map((item, i) => studyMaterial(item, i))} videos={videos} />;

  return <LearningTrail number="11" className={styles.page} title={<>Pensamento <em>criativo.</em></>}
    question={question}
    introduction="Transforme uma leitura em uma atividade de cinco minutos. Crie alternativas, teste uma instrução e revise o que a pessoa consegue fazer com ela."
    picture={picture}
    facts={["4 encontros de 50 min", "3h20 de formação", books.length + " livros", videos.length + " vídeos", "Aplicação após duas semanas"]}
    formatLink={{href: "/trilhas/pensamento-criativo?modo=individual", label: "Estudar individualmente"}}
    start={{ id: "encontro-1", label: "Começar a trilha" }} resources={{ id: "referencias", label: "Explorar referências" }}
    sections={[{ id: "investigacao", label: "A investigação" }, { id: "percurso", label: "Percurso" },
      { id: "encontros", label: "Encontros" }, { id: "caderno", label: "Caderno e materiais" },
      { id: "referencias", label: "PDFs e livros" }, { id: "videos", label: "Vídeos" },
      { id: "avaliacao", label: "Avaliação" }, { id: "retorno", label: "Aplicação no trabalho" }]}
    closing={{ title: <>O que você mudaria <em>na próxima tentativa?</em></>, text: course.continuation }} credit="Pensamento criativo">
    <section id="investigacao" className="learning-section learning-wrap">
      <div className="learning-two-col"><div><span className="eyebrow dark">O PONTO DE PARTIDA</span>
        <h2>Que pergunta <em>abre possibilidades?</em></h2></div><div className="reading-copy"><p>{course.intro}</p>
        <p>Guarde os primeiros esboços. Na última etapa, volte a eles para identificar qual observação fez você mudar uma instrução.</p>
      </div></div>
      <div className="learning-quote"><span>PERGUNTA QUE ATRAVESSA A TRILHA</span><p>O que alguém conseguiu fazer ao receber apenas a sua instrução?</p></div>
    </section>
    <TrailSteps title={<>Da primeira ideia <em>à versão revista.</em></>}
      description="Reformule a pergunta, compare maneiras de aprender e acompanhe o uso do protótipo. Depois, leve o método a uma passagem de turno." steps={steps} />
    <GuidedStudySections course={course} number="11" slug="pensamento-criativo" title="Pensamento criativo"
      filePrefix="Pensamento_Criativo" materials={course.materials.map((item, i) => studyMaterial(item, i, true))} editorial={editorial}
      editorialMaterials={editorial ? course.nextResources.map((item, i) => studyMaterial(item, i)) : []}
      books={books} booksTitle="Cinco livros para trabalhar com o caso" otherSources={course.references.map((item, i) => studyMaterial(item, i))} videos={videos} />
  </LearningTrail>;
}
