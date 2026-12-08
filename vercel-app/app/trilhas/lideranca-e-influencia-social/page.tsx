import { notFound, redirect } from "next/navigation";
import { auth } from "../../../auth";
import { permittedEmail, permittedTrail } from "../../../lib/individual-access";
import { roleForEmailAsync } from "../../../lib/access";
import { can } from "../../../lib/permissions";
import { getGuidedCourse } from "../../../lib/guided-course";
import { studyMaterial } from "../../../data/study-material";
import { books, videos } from "../../../data/recursos-lideranca-influencia";
import IndividualTrail from "../../components/IndividualTrail";
import GuidedStudySections from "../../components/GuidedStudySections";
import LearningTrail, { TrailSteps } from "../../components/LearningTrail";
import styles from "../../components/guided-study.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Trilha 12 — Liderança e influência social | Biblioteca Atemporal",
  robots: { index: false, follow: false, noarchive: true } };

export default async function LiderancaInfluenciaSocial({searchParams}: {searchParams: Promise<{modo?: string}>}) {
  const session = await auth();
  const email = session?.user?.email;
  const individual = (await searchParams).modo === "individual";
  if (!email) redirect(individual ? "/entrar?estudo=12" : "/entrar");
  if (!await permittedTrail(session?.user?.email,"lideranca-e-influencia-social")) redirect("/painel?acesso=restrito");
  const editorial = can(await roleForEmailAsync(email), "drafts:read") && await permittedEmail(email, "drafts:read");
  const course = getGuidedCourse(process.env.BIBLIOTECA_LIDERANCA_INFLUENCIA);
  if (!course) notFound();
  const steps = course.lessons.map((lesson, i) => ({ title: lesson.title, body: lesson.result,
    action: { id: "encontro-" + (i + 1), label: "Abrir encontro " + (i + 1) } }));

  const picture = { src: "https://escolaatemporal.com.br/wp-content/uploads/2026/08/DSC9502-1024x681.jpg",
      width: 1024, height: 681, photograph: true, alt: "Participantes conversam em grupo durante uma formação da Escola Atemporal.",
      caption: "LIDERANÇA E INFLUÊNCIA SOCIAL · ESCOLA ATEMPORAL" };
  const question = "Como você pode abrir espaço para uma contribuição importante antes de decidir?";
  if (individual) return <IndividualTrail number="12" slug="lideranca-e-influencia-social" title="Liderança e influência social"
    email={email} course={course} question={question} picture={picture} materials={course.materials.map((item, i) => studyMaterial(item, i, true))} books={books}
    booksTitle="Cinco livros para trabalhar com o caso" otherSources={course.references.map((item, i) => studyMaterial(item, i))} videos={videos} />;

  return <LearningTrail number="12" className={styles.page} title={<>Liderança e <em>influência social.</em></>}
    question={question}
    introduction="Pratique escuta, decisão com critérios e comunicação clara dos próximos passos, mesmo quando ainda há informações em aberto."
    picture={picture}
    facts={["4 encontros de 50 min", "3h20 de formação", books.length + " livros", videos.length + " vídeos", "Prática acompanhada por 14 dias"]}
    formatLink={{href: "/trilhas/lideranca-e-influencia-social?modo=individual", label: "Estudar individualmente"}}
    start={{ id: "encontro-1", label: "Começar a trilha" }} resources={{ id: "referencias", label: "Explorar materiais" }}
    sections={[{ id: "investigacao", label: "A investigação" }, { id: "percurso", label: "Percurso" },
      { id: "encontros", label: "Encontros" }, { id: "caderno", label: "Caderno e materiais" },
      { id: "referencias", label: "PDFs e livros" }, { id: "videos", label: "Vídeos" },
      { id: "avaliacao", label: "Avaliação" }, { id: "retorno", label: "Aplicação no trabalho" }]}
    closing={{ title: <>Que contribuição ajudou <em>a mudar sua decisão?</em></>, text: course.continuation }} credit="Liderança e influência social">
    <section id="investigacao" className="learning-section learning-wrap">
      <div className="learning-two-col"><div><span className="eyebrow dark">O PONTO DE PARTIDA</span>
        <h2>Como mobilizar pessoas <em>em torno de um propósito?</em></h2></div><div className="reading-copy"><p>{course.intro}</p>
        <p>Registre quem foi ouvido, quais critérios orientaram a escolha e como a decisão será acompanhada. No fechamento, volte às anotações e identifique qual perspectiva alterou ou confirmou o caminho escolhido.</p>
      </div></div>
      <div className="learning-quote"><span>PERGUNTA QUE ATRAVESSA A TRILHA</span><p>Que perspectiva precisa ser ouvida para que a decisão seja responsável?</p></div>
    </section>
    <TrailSteps title={<>Da escuta <em>ao compromisso compartilhado.</em></>}
      description="Convide perspectivas, explicite critérios e acompanhe como a decisão se transforma em ação. Depois, leve o método a uma situação real." steps={steps} />
    <GuidedStudySections course={course} number="12" slug="lideranca-e-influencia-social" title="Liderança e influência social"
      filePrefix="Lideranca_Influencia_Social" materials={course.materials.map((item, i) => studyMaterial(item, i, true))} editorial={editorial}
      editorialMaterials={editorial ? course.nextResources.map((item, i) => studyMaterial(item, i)) : []}
      books={books} booksTitle="Cinco livros para trabalhar com o caso" otherSources={course.references.map((item, i) => studyMaterial(item, i))} videos={videos} />
  </LearningTrail>;
}
