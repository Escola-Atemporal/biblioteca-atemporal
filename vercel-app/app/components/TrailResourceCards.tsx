export type TrailVideo = {
  title: string;
  href: string;
  image: string | null;
  creator: string;
  topic?: string;
  observation: string;
  question: string;
  coverLabel?: string;
};

export function TrailVideoGrid({ videos }: { videos: readonly TrailVideo[] }) {
  return <div className="learning-videos">
    {videos.map(video => <article className="learning-video" key={video.href}>
      <a href={video.href} className="curated-video-cover" target="_blank" rel="noopener noreferrer"
        aria-label={"Assistir na fonte original: " + video.title}>
        <div className="learning-video-icon">
          {video.image ? <img src={video.image} alt="" width="480" height="360" loading="lazy" />
            : <div className="video-curadoria-placeholder"><span>{video.coverLabel ?? video.creator}</span><strong>{video.title}</strong></div>}
          <span className="learning-video-play" aria-hidden="true"><span className="trail-play-disc" /></span>
        </div>
      </a>
      <div className="learning-video-body">
        <span>{video.creator}</span><h3>{video.title}</h3>
        {video.topic && <p className="learning-video-theme">{video.topic}</p>}
        <p>{video.observation}</p>
        <p className="learning-prompt"><strong>Pergunta-guia:</strong> {video.question}</p>
        <a href={video.href} target="_blank" rel="noopener noreferrer" aria-label={"Assistir a " + video.title}>Assistir na fonte original ↗</a>
      </div>
    </article>)}
  </div>;
}

export type TrailBook = {
  id?: string;
  titulo: string; capa: string; tom: string; tipo: string; resumo: string; urlFonte: string;
  autor?: string; instituicao?: string; ano?: string; formato?: string; categoria?: string; idioma?: string;
  recomendacao?: string; pergunta?: string; acesso?: string; direitos?: string; urlDownload?: string;
  acaoFonte?: string; complemento?: { href: string; label: string };
};

export function TrailBookCard({ livro, index, trilha }: { livro: TrailBook; index: number; trilha: string }) {
  const downloadLabel = livro.formato === "EPUB" ? "Abrir EPUB" : "Abrir / baixar PDF";
  const metadata = [livro.tipo, livro.ano, livro.formato].filter(Boolean).join(" · ");
  const tags = [livro.categoria, livro.idioma].filter(Boolean);
  return <article className="book-reference-card" id={livro.id}>
    <div className={"book-reference-cover tone-" + livro.tom} aria-hidden="true">
      <span className="book-cover-mark">ESCOLA ATEMPORAL / TRILHA {trilha}</span>
      <span className="book-cover-index">{String(index + 1).padStart(2, "0")}</span>
      <strong>{livro.capa}</strong><span className="book-cover-base">REFERÊNCIA DE LEITURA ↗</span>
    </div>
    <div className="book-reference-info">
      <div className="book-reference-eyebrow">{metadata}</div><h4>{livro.titulo}</h4>
      {(livro.autor || livro.instituicao) && <p className="book-reference-author">{livro.autor}{livro.instituicao && <span>{livro.autor ? " · " : ""}{livro.instituicao}</span>}</p>}
      {tags.length > 0 && <div className="book-reference-taxonomy">{tags.map(tag => <span key={tag}>{tag}</span>)}</div>}
      <p className="book-reference-summary">{livro.resumo}</p>
      {livro.recomendacao && <p className="book-reference-guide"><strong>Por onde começar:</strong> {livro.recomendacao}</p>}
      {livro.pergunta && <p className="book-reference-question"><strong>Para refletir:</strong> {livro.pergunta}</p>}
      {livro.acesso && <p className="book-reference-access">{livro.acesso}</p>}
      <div className="book-reference-actions">
        {livro.urlDownload ? <a className="book-download" href={livro.urlDownload} target="_blank" rel="noopener noreferrer"
          aria-label={downloadLabel + ": " + livro.titulo}>{downloadLabel} <span aria-hidden="true">↗</span></a>
          : !livro.acaoFonte && <span className="book-record-only">Arquivo pelo site da fonte</span>}
        {livro.urlFonte !== livro.urlDownload && <a className={livro.acaoFonte && !livro.urlDownload ? "book-download" : "book-source"}
          href={livro.urlFonte} target="_blank" rel="noopener noreferrer" aria-label={(livro.acaoFonte ?? "Ver fonte e licença") + ": " + livro.titulo}>
          {livro.acaoFonte ?? "Ver fonte e licença"} <span aria-hidden="true">↗</span>
        </a>}
        {livro.complemento && <a className="book-source" href={livro.complemento.href} target="_blank" rel="noopener noreferrer"
          aria-label={livro.complemento.label + ": " + livro.titulo}>{livro.complemento.label} <span aria-hidden="true">↗</span></a>}
      </div>
      {livro.direitos && <p className="book-reference-rights">{livro.direitos}</p>}
    </div>
  </article>;
}

export function TrailBookShelf({ books, trail, title, introduction }: {
  books: TrailBook[]; trail: string; title: string; introduction?: string;
}) {
  return <div className="learning-book-group">
    <div className="learning-book-group-head"><div><h3>{title}</h3></div>
      {introduction && <p>{introduction}</p>}
    </div>
    <div className="learning-book-grid">
      {books.map((livro, index) => <TrailBookCard key={livro.urlFonte} trilha={trail} livro={livro} index={index} />)}
    </div>
  </div>;
}
