import type { Course } from "../../lib/guided-course";
import ReflectionQuestionLink from "./ReflectionQuestionLink";
import StudyWorksheet from "./StudyWorksheet";
import { TrailBookShelf, TrailVideoGrid, type TrailBook, type TrailVideo } from "./TrailResourceCards";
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
            {lesson.table && <div className={styles.caseTable}><table>
              <caption>{lesson.table.caption}</caption>
              <thead><tr>{lesson.table.headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead>
              <tbody>{lesson.table.rows.map((row, n) => <tr key={n}>
                <th scope="row">{row[0]}</th>{row.slice(1).map((cell, col) => <td key={col}>{cell}</td>)}
              </tr>)}</tbody>
            </table></div>}
            <StudyWorksheet courseTitle={title} filePrefix={filePrefix} id={id} title={lesson.title} questions={lesson.questions} />
          </details>
          <ReflectionQuestionLink trail={slug} question={lesson.questions[0]} />
          {editorial && <details><summary>Consultar o roteiro de facilitação</summary>
            <ol>{lesson.plan.map(step => <li key={step}>{step}</li>)}</ol>
          </details>}
        </article>;
      })}
    </section>

    <section id="caderno" className="learning-section learning-books"><div className="learning-wrap">
      <div className="learning-section-header"><div><span className="eyebrow dark">ACERVO DA ESCOLA</span>
        <h2>Caderno e <em>materiais.</em></h2></div></div>
      {materials.length > 0 && <TrailBookShelf trail={number} books={materials} title="Materiais dos encontros"
        introduction="Abra o caderno para acompanhar os casos e guardar suas respostas ao longo dos quatro encontros." />}
    </div></section>
    <section id="referencias" className="learning-section learning-books"><div className="learning-wrap">
      <div className="learning-section-header"><div><span className="eyebrow dark">CURADORIA DE FONTES</span>
        <h2>Leituras para <em>aprofundar.</em></h2></div></div>
      {books.length > 0 && <TrailBookShelf trail={number} books={books} title={booksTitle}
        introduction="Escolha uma leitura e use as indicações para relacioná-la ao caso do encontro." />}
      {otherSources.length > 0 && <TrailBookShelf trail={number} books={otherSources}
        title="Guias, pesquisas e fontes de estudo" />}
      {books.length === 0 && otherSources.length === 0 && videos.length > 0 && <a className="outline" href="#videos">Ver referências em vídeo ↓</a>}
    </div></section>
    {videos.length > 0 && <section id="videos" className="learning-section learning-muted" aria-labelledby="titulo-videos">
      <div className="learning-wrap"><div className="learning-section-header"><div>
        <span className="eyebrow dark">REPERTÓRIO AUDIOVISUAL</span>
        <h2 id="titulo-videos">Vídeos e <em>conversas.</em></h2></div>
        <p>Escolha um vídeo e leve a pergunta-guia para o próximo encontro.</p>
      </div><TrailVideoGrid videos={videos} /></div>
    </section>}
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
