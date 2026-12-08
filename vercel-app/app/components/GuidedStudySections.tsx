import type { Course } from "../../lib/guided-course";
import ReflectionQuestionLink from "./ReflectionQuestionLink";
import StudyTable from "./StudyTable";
import StudyResources from "./StudyResources";
import StudyWorksheet from "./StudyWorksheet";
import { TrailBookShelf, type TrailBook, type TrailVideo } from "./TrailResourceCards";
import styles from "./guided-study.module.css";

type Props = {
  course: Course; title: string; number: string; slug: string; filePrefix: string;
  materials: TrailBook[]; editorialMaterials: TrailBook[]; books: TrailBook[]; videos: TrailVideo[];
  editorial: boolean; otherSources?: TrailBook[]; booksTitle?: string;
};

export default function GuidedStudySections({ course, title, slug, number, filePrefix, materials, editorialMaterials,
  books, videos, editorial, otherSources = [], booksTitle = "Livros, PDFs e fontes de estudo" }: Props) {
  return <>
    <section id="encontros" className="learning-section learning-wrap">
      <div className="learning-section-header"><div><span className="eyebrow dark">INVESTIGAÇÃO GUIADA</span>
        <h2>Encontros de <em>aprendizagem.</em></h2></div></div>
      {course.lessons.map((lesson, i) => {
        const id = "encontro-" + (i + 1);
        return <article id={id} key={id} className={styles.lesson}>
          <span className={styles.label}>ENCONTRO {String(i + 1).padStart(2, "0")} · 50 MINUTOS</span>
          <h3>{lesson.title}</h3><p>{lesson.reading}</p>
          <div className={styles.case}><h4>Para investigar</h4>
            {lesson.situation.map(line => <p key={line}>{line}</p>)}
          </div>
          <p><strong>Entrega do encontro. </strong>{lesson.result}</p>
          <details><summary>Fazer a atividade</summary>
            {lesson.table && <StudyTable table={lesson.table} />}
            <StudyWorksheet courseTitle={title} filePrefix={filePrefix} id={id} title={lesson.title} questions={lesson.questions} bulletin={lesson.bulletin} />
          </details>
          <ReflectionQuestionLink trail={slug} question={lesson.questions[0]} />
          {editorial && <details><summary>Consultar o roteiro de facilitação</summary>
            <ol>{lesson.plan.map(step => <li key={step}>{step}</li>)}</ol>
          </details>}
        </article>;
      })}
    </section>

    <StudyResources {...{number, materials, books, videos, otherSources, booksTitle}} />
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
          <StudyWorksheet courseTitle={title} filePrefix={filePrefix} id="retorno" title="Aplicação no trabalho" questions={course.followQuestions} />
        </details>
      </div>
      {editorialMaterials.length > 0 && <div className={"learning-books " + styles.next}><TrailBookShelf trail={number}
        books={editorialMaterials} title="Continuidade do percurso" /></div>}
    </section>
  </>;
}
