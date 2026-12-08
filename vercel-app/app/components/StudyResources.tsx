import { TrailBookShelf, TrailVideoGrid, type TrailBook, type TrailVideo } from "./TrailResourceCards";

export type StudyResourceProps = {
  number: string; materials: TrailBook[]; books: TrailBook[]; videos: TrailVideo[];
  otherSources?: TrailBook[]; booksTitle?: string;
};

export default function StudyResources({number, materials, books, videos, otherSources = [],
  booksTitle = "Livros, PDFs e fontes de estudo", individual = false}: StudyResourceProps & {individual?: boolean}) {
  return <>
    <section id="caderno" className="learning-section learning-books"><div className="learning-wrap">
      <div className="learning-section-header"><div><span className="eyebrow dark">ACERVO DA ESCOLA</span>
        <h2>Caderno e <em>materiais.</em></h2></div></div>
      {materials.length > 0 && <TrailBookShelf trail={number} books={materials} title="Materiais dos encontros"
        introduction={individual ? "O caderno da turma está disponível como leitura complementar. Os casos e as respostas do estudo individual ficam nas etapas acima." : "Abra o caderno para acompanhar os casos e guardar suas respostas ao longo dos quatro encontros."} />}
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
        <p>{individual ? "Se quiser aprofundar, escolha um vídeo e responda à pergunta-guia no seu ritmo." : "Escolha um vídeo e leve a pergunta-guia para o próximo encontro."}</p>
      </div><TrailVideoGrid videos={videos} /></div>
    </section>}
  </>;
}
