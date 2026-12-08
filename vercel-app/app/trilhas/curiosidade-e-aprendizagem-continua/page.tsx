import { notFound, redirect } from "next/navigation";
import { auth } from "../../../auth";
import { permittedEmail, permittedTrail } from "../../../lib/individual-access";
import { roleForEmailAsync } from "../../../lib/access";
import { can } from "../../../lib/permissions";
import { getGuidedCourse } from "../../../lib/guided-course";
import { studyMaterial } from "../../../data/study-material";
import { books, videos } from "../../../data/recursos-curiosidade-aprendizagem";
import IndividualTrail from "../../components/IndividualTrail";
import GuidedStudySections from "../../components/GuidedStudySections";
import LearningTrail, { TrailSteps } from "../../components/LearningTrail";
import styles from "../../components/guided-study.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Trilha 13 — Curiosidade e aprendizagem contínua | Biblioteca Atemporal",
  robots: { index: false, follow: false, noarchive: true } };

export default async function CuriosidadeAprendizagemContinua({searchParams}: {searchParams: Promise<{modo?: string}>}) {
  const session = await auth();
  const email = session?.user?.email;
  const individual = (await searchParams).modo === "individual";
  if (!email) redirect(individual ? "/entrar?estudo=13" : "/entrar");
  if (!await permittedTrail(session?.user?.email,"curiosidade-e-aprendizagem-continua")) redirect("/painel?acesso=restrito");
  const editorial = can(await roleForEmailAsync(email), "drafts:read") && await permittedEmail(email, "drafts:read");
  const course = getGuidedCourse(process.env.BIBLIOTECA_CURIOSIDADE_APRENDIZAGEM);
  if (!course) notFound();
  const steps = course.lessons.map((lesson, i) => ({ title: lesson.title, body: lesson.result,
    action: { id: "encontro-" + (i + 1), label: "Abrir encontro " + (i + 1) } }));

  const picture = { src: "https://escolaatemporal.com.br/wp-content/uploads/2026/08/DSC9502-1024x681.jpg",
      width: 1024, height: 681, photograph: true, alt: "Participante consulta materiais de estudo durante uma formação da Escola Atemporal.",
      caption: "CURIOSIDADE E APRENDIZAGEM CONTÍNUA · ESCOLA ATEMPORAL" };
  const question = "Que evidência ajudaria a revisar uma conclusão apressada?";
  if (individual) return <IndividualTrail number="13" slug="curiosidade-e-aprendizagem-continua" title="Curiosidade e aprendizagem contínua"
    email={email} course={course} question={question} picture={picture} materials={course.materials.map((item, i) => studyMaterial(item, i, true))} books={books}
    booksTitle="Cinco livros para apoiar a aprendizagem" otherSources={course.references.map((item, i) => studyMaterial(item, i))} videos={videos} />;

  return <LearningTrail number="13" className={styles.page} title={<>Curiosidade e <em>aprendizagem contínua.</em></>}
    question={question}
    introduction="Transforme dúvidas em perguntas investigáveis, procure evidências e teste pequenas hipóteses para aprender com a prática."
    picture={picture}
    facts={["4 encontros de 50 min", "3h20 de formação", books.length + " livros", videos.length + " vídeos", "Prática acompanhada por 14 dias"]}
    formatLink={{href: "/trilhas/curiosidade-e-aprendizagem-continua?modo=individual", label: "Estudar individualmente"}}
    start={{ id: "encontro-1", label: "Começar a trilha" }} resources={{ id: "referencias", label: "Explorar materiais" }}
    sections={[{ id: "investigacao", label: "A investigação" }, { id: "percurso", label: "Percurso" },
      { id: "encontros", label: "Encontros" }, { id: "caderno", label: "Caderno e materiais" },
      { id: "referencias", label: "PDFs e livros" }, { id: "videos", label: "Vídeos" },
      { id: "avaliacao", label: "Avaliação" }, { id: "retorno", label: "Aplicação no trabalho" }]}
    closing={{ title: <>Que pergunta você vai <em>continuar investigando?</em></>, text: course.continuation }} credit="Curiosidade e aprendizagem contínua">
    <section id="investigacao" className="learning-section learning-wrap">
      <div className="learning-two-col"><div><span className="eyebrow dark">O PONTO DE PARTIDA</span>
        <h2>Como transformar uma dúvida <em>em aprendizagem?</em></h2></div><div className="reading-copy"><p>{course.intro}</p>
        <p>Separe observação, interpretação e hipótese. Escolha uma fonte pertinente, teste uma pequena ideia e registre o que aprendeu.</p>
      </div></div>
      <div className="learning-quote"><span>PERGUNTA QUE ATRAVESSA A TRILHA</span><p>Que evidência poderia mudar sua interpretação?</p></div>
    </section>
    <TrailSteps title={<>Da pergunta <em>à próxima tentativa.</em></>}
      description="Investigue respostas incompletas sem presumir suas causas e experimente uma ferramenta nova sem comprometer as entregas atuais." steps={steps} />
    <GuidedStudySections course={course} number="13" slug="curiosidade-e-aprendizagem-continua" title="Curiosidade e aprendizagem contínua"
      filePrefix="Curiosidade_Aprendizagem_Continua" materials={course.materials.map((item, i) => studyMaterial(item, i, true))} editorial={editorial}
      editorialMaterials={editorial ? course.nextResources.map((item, i) => studyMaterial(item, i)) : []}
      books={books} booksTitle="Cinco livros para apoiar a aprendizagem" otherSources={course.references.map((item, i) => studyMaterial(item, i))} videos={videos} />
  </LearningTrail>;
}
