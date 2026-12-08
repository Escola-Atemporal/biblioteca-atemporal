import LearningTrail from "./LearningTrail";
import type { Course } from "../../lib/guided-course";
import { individualLessons, readWorksheets } from "../../lib/individual-study";
import { SOLO_SECTIONS } from "../../lib/learning-progress";
import { saveLearningProgress } from "../painel/progresso/actions";
import IndividualWorksheet from "./IndividualWorksheet";
import StudyResources, { type StudyResourceProps } from "./StudyResources";
import StudyTable from "./StudyTable";
import styles from "./guided-study.module.css";

type Props = StudyResourceProps & {
  slug: string; title: string; email: string; course: Course; question: string;
  picture: {src: string; alt: string; caption: string; width: number; height: number; photograph?: boolean};
};

export default async function IndividualTrail({email, slug, title, course, question, picture, ...resources}: Props) {
  const lessons = individualLessons(resources.number);
  const notes = await readWorksheets(email.trim().toLowerCase(), slug, SOLO_SECTIONS.map(([id]) => id));
  const sections = SOLO_SECTIONS.map(([id], i) => ({id, label: i === 4 ? "Duas semanas depois" : "Etapa " + (i+1)}));
  return <LearningTrail number={resources.number} title={title} className={styles.page} picture={picture}
    question={question} introduction="Estude individualmente, no seu ritmo. Leia o caso, escreva sua tentativa e compare com a resposta comentada. Todos os dados para as atividades estão nesta página."
    facts={["Estudo individual", "4 etapas de cerca de 35 min", "Aplicação em duas semanas"]}
    start={{id: "individual-1", label: "Iniciar estudo individual"}} resources={{id: "referencias", label: "Explorar referências"}}
    formatLink={{href: "/trilhas/" + slug, label: "Abrir versão em grupo"}}
    sections={[...sections, {id:"caderno",label:"Caderno"}, {id:"referencias",label:"PDFs e livros"},
      ...(resources.videos.length ? [{id:"videos",label:"Vídeos"}] : [])]}
    closing={{title: "O que mudou na sua decisão?", text: "Volte ao seu caderno e releia a primeira tentativa ao lado da última. Identifique uma escolha que agora você consegue justificar com evidências."}} credit={title}>
    <div className="learning-section learning-wrap">
      <div className="learning-section-header"><div><span className="eyebrow dark">PERCURSO INDIVIDUAL</span>
        <h2>Da tentativa à <em>revisão.</em></h2></div>
        <p>Em cada etapa, reserve cerca de 5 minutos para ler, 20 para resolver e 10 para conferir e revisar. Ao salvar sua resposta, você poderá reabri-la na mesma etapa pelo painel.</p></div>
      {lessons.map((lesson, i) => {
        const step = sections[i].id;
        const table = i < 4 ? course.lessons[i].table : undefined;
        const activity = <>
          <div className={styles.case}><h4>O caso</h4>{lesson.case.map(line => <p key={line}>{line}</p>)}</div>
          {table && <StudyTable table={table} />}
          <h4>Sua investigação</h4><ol className={styles.soloTasks}>{lesson.tasks.map(task => <li key={task}>{task}</li>)}</ol>
          <details><summary>Preciso de uma pista</summary><p className={styles.hint}>{lesson.hint}</p></details>
          <IndividualWorksheet slug={slug} step={step} title={lesson.title} initial={notes?.[i] ?? ""}
            bulletin={course.lessons[i]?.bulletin} available={notes !== null} feedback={lesson.feedback} check={lesson.check}/>
        </>;
        return <section className={styles.lesson} key={step} id={step} aria-labelledby={step + "-titulo"}>
          <span className={styles.label}>{i === 4 ? "DUAS SEMANAS DEPOIS · APLICAÇÃO INDIVIDUAL" : "ETAPA " + (i+1) + " DE 4 · CERCA DE 35 MIN"}</span>
          <h3 id={step + "-titulo"}>{lesson.title}</h3>
          <p><strong>Sua entrega. </strong>{lesson.outcome}</p>
          {resources.number === "08" && i === 2
            ? <details><summary>Já fiz a triagem. Abrir o teste do piloto</summary>{activity}</details>
            : activity}
          {i === 3 && notes && <form action={saveLearningProgress} className={styles.finish}>
            <input type="hidden" name="trail" value={slug}/><input type="hidden" name="section" value={step}/>
            <input type="hidden" name="status" value="concluida"/>
            <button type="submit">Marcar trilha como concluída</button>
          </form>}
          {i < 4 && <a className={styles.soloNext} href={"#" + sections[i+1].id}>{i===3 ? "Ir à aplicação em duas semanas" : "Ir para a etapa " + (i+2)} ↓</a>}
        </section>;
      })}
    </div>
    <StudyResources {...resources} individual />
  </LearningTrail>;
}
