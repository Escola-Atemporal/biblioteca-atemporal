import { notFound, redirect } from "next/navigation";
import { auth } from "../../../auth";
import { permittedEmail, permittedTrail } from "../../../lib/individual-access";
import { roleForEmailAsync } from "../../../lib/access";
import { can } from "../../../lib/permissions";
import { getGuidedCourse } from "../../../lib/guided-course";
import { studyMaterial } from "../../../data/study-material";
import { books, videos } from "../../../data/recursos-agilidade";
import IndividualTrail from "../../components/IndividualTrail";
import GuidedStudySections from "../../components/GuidedStudySections";
import LearningTrail, { TrailSteps } from "../../components/LearningTrail";
import styles from "../../components/guided-study.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Trilha 09 — Agilidade, flexibilidade e resiliência | Biblioteca Atemporal",
  robots: { index: false, follow: false, noarchive: true } };

export default async function Agilidade({searchParams}: {searchParams: Promise<{modo?: string}>}) {
  const session = await auth();
  const email = session?.user?.email;
  const individual = (await searchParams).modo === "individual";
  if (!email) redirect(individual ? "/entrar?estudo=09" : "/entrar");
  if (!await permittedTrail(session?.user?.email,"agilidade-flexibilidade-e-resiliencia")) redirect("/painel?acesso=restrito");
  const editorial = can(await roleForEmailAsync(email), "drafts:read") && await permittedEmail(email, "drafts:read");
  const course = getGuidedCourse(process.env.BIBLIOTECA_AGILIDADE);
  if (!course) notFound();
  const steps = course.lessons.map((lesson, i) => ({ title: lesson.title, body: lesson.result,
    action: { id: "encontro-" + (i + 1), label: "Abrir encontro " + (i + 1) } }));

  const picture = { src: "https://escolaatemporal.com.br/wp-content/uploads/2026/08/DSC9502-1024x681.jpg",
      width: 1024, height: 681, photograph: true, alt: "Facilitadora em conversa com um grupo durante uma formação da Escola Atemporal.",
      caption: "FORMAÇÃO EM GRUPO · ESCOLA ATEMPORAL" };
  const question = "O que precisa continuar possível quando o plano muda?";
  if (individual) return <IndividualTrail number="09" slug="agilidade-flexibilidade-e-resiliencia" title="Agilidade, flexibilidade e resiliência"
    email={email} course={course} question={question} picture={picture} materials={course.materials.map((item, i) => studyMaterial(item, i, true))} books={books}
    booksTitle="Cinco livros para trabalhar com o caso" otherSources={course.references.map((item, i) => studyMaterial(item, i))} videos={videos} />;

  return <LearningTrail number="09" className={styles.page} title={<>Agilidade, flexibilidade e <em>resiliência.</em></>}
    question={question}
    introduction="Uma oficina perde a sala de vídeo vinte minutos antes de começar. Escolha outro caminho, leia os sinais de acesso e prepare a passagem para o próximo turno."
    picture={picture}
    facts={["4 encontros de 50 min", "3h20 de formação", books.length + " livros", videos.length + " vídeos", "Aplicação após duas semanas"]}
    formatLink={{href: "/trilhas/agilidade-flexibilidade-e-resiliencia?modo=individual", label: "Estudar individualmente"}}
    start={{ id: "encontro-1", label: "Começar a trilha" }} resources={{ id: "referencias", label: "Explorar referências" }}
    sections={[{ id: "investigacao", label: "A investigação" }, { id: "percurso", label: "Percurso" },
      { id: "encontros", label: "Encontros" }, { id: "caderno", label: "Caderno e materiais" },
      { id: "referencias", label: "PDFs e livros" }, { id: "videos", label: "Vídeos" },
      { id: "avaliacao", label: "Avaliação" }, { id: "retorno", label: "Aplicação no trabalho" }]}
    closing={{ title: <>O que você prepararia <em>para a próxima vez?</em></>, text: course.continuation }} credit="Agilidade, flexibilidade e resiliência">
    <section id="investigacao" className="learning-section learning-wrap">
      <div className="learning-two-col"><div><span className="eyebrow dark">O PONTO DE PARTIDA</span>
        <h2>O que merece <em>continuar?</em></h2></div><div className="reading-copy"><p>{course.intro}</p>
        <p>A oficina e a Carta são casos simulados. Registre sua primeira decisão antes de abrir cada boletim e compare as versões ao final.</p>
      </div></div>
      <div className="learning-quote"><span>PERGUNTA QUE ATRAVESSA A TRILHA</span><p>Que sinal justificaria mudar o plano e quem sentiria o efeito dessa escolha?</p></div>
    </section>
    <TrailSteps title={<>Quatro encontros para <em>rever uma decisão.</em></>}
      description="Defina o compromisso, compare alternativas, acompanhe quem conseguiu participar e transfira o aprendizado para a Carta Atemporal." steps={steps} />
    <GuidedStudySections course={course} number="09" slug="agilidade-flexibilidade-e-resiliencia" title="Agilidade, flexibilidade e resiliência"
      filePrefix="Agilidade_Flexibilidade_e_Resiliencia" materials={course.materials.map((item, i) => studyMaterial(item, i, true))} editorial={editorial}
      editorialMaterials={editorial ? course.nextResources.map((item, i) => studyMaterial(item, i)) : []}
      books={books} booksTitle="Cinco livros para trabalhar com o caso" otherSources={course.references.map((item, i) => studyMaterial(item, i))} videos={videos} />
  </LearningTrail>;
}
