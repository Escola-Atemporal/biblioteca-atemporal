import { notFound, redirect } from "next/navigation";
import { auth } from "../../../auth";
import { roleForEmailAsync } from "../../../lib/access";
import { permittedEmail, permittedTrail } from "../../../lib/individual-access";
import { getGuidedCourse } from "../../../lib/guided-course";
import { can } from "../../../lib/permissions";
import LearningTrail, { TrailSteps } from "../../components/LearningTrail";
import IndividualTrail from "../../components/IndividualTrail";
import GuidedStudySections from "../../components/GuidedStudySections";
import { asBook, trailResources } from "../../../data/recursos-letramento-ia";
import styles from "../../components/guided-study.module.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Trilha 07 — Letramento em IA | Biblioteca Atemporal",
  robots: { index: false, follow: false, noarchive: true },
};

export default async function LetramentoIA({searchParams}: {searchParams: Promise<{modo?: string}>}) {
  const session = await auth();
  const email = session?.user?.email;
  const individual = (await searchParams).modo === "individual";
  if (!email) redirect(individual ? "/entrar?estudo=07" : "/entrar");
  if (!await permittedTrail(session?.user?.email,"letramento-em-ia")) redirect("/painel?acesso=restrito");
  const role = await roleForEmailAsync(email);
  const editorial = can(role, "drafts:read") && await permittedEmail(email, "drafts:read");
  const course = getGuidedCourse(process.env.BIBLIOTECA_LETRAMENTO_IA);
  if (!course) notFound();

  const materials = editorial && !individual ? course.materials : course.materials.filter(item => item.title.startsWith("Caderno "));
  const { books, videos } = trailResources(course.references, materials);
  const steps = course.lessons.map((lesson, i) => ({
    title: lesson.title, body: lesson.result, action: { id: "encontro-" + (i + 1), label: "Abrir encontro " + (i + 1) },
  }));

  const picture = {
      src: "https://escolaatemporal.com.br/wp-content/uploads/2026/08/DSC9619-1024x681.jpg",
      width: 1024, height: 681, photograph: true, alt: "Participantes da Escola reunidos em torno de uma atividade de grupo.",
      caption: "EXPERIÊNCIA COLETIVA · ESCOLA ATEMPORAL",
    };
  const question = "Que evidência você precisa conferir antes de assumir uma decisão?";
  if (individual) return <IndividualTrail number="07" slug="letramento-em-ia" title="Letramento em IA"
    email={email} course={course} question={question} picture={picture} materials={materials.map(asBook)} books={books} videos={videos} />;

  return <LearningTrail number="07" className={styles.page}
    title={<>Letramento <em>em IA.</em></>}
    question={question}
    introduction="Em quatro encontros, você vai investigar onde a IA participa do trabalho, conferir uma síntese com as fontes originais e decidir o que cabe delegar."
    picture={picture}
    facts={[`${course.lessons.length} encontros de 50 min`, "3h20 de formação",
      `${books.length + videos.length} referências de estudo`, "Aplicação após duas semanas"]}
    formatLink={{href: "/trilhas/letramento-em-ia?modo=individual", label: "Estudar individualmente"}}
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

    <GuidedStudySections course={course} number="07" title="Letramento em IA" slug="letramento-em-ia" filePrefix="Letramento_em_IA"
      materials={materials.map(asBook)} editorialMaterials={editorial ? course.nextResources.map(asBook) : []}
      editorial={editorial} books={books} videos={videos} />
  </LearningTrail>;
}
