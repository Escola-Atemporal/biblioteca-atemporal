import HomeNavigation from "./components/HomeNavigation";
import TrailCover, { type TrailSlide } from "./components/TrailCover";
import materials from "../data/capas-materiais.json";
import shelf from "./components/trail-shelf.module.css";
import BrandLogo from "./components/BrandLogo";
import Link from "next/link";
import type { Metadata } from "next";
import { LEARNING_TRAILS, THEMATIC_LOGIN, THEMATIC_VIDEO_LOGIN, TRAIL_COUNT } from "../lib/learning-progress";
import catalog from "../data/catalogo-publico.json";

export const metadata: Metadata = {
  title: "Biblioteca Atemporal | Repertórios que permanecem",
  description: "Explore as trilhas de desenvolvimento humano, reflexões e referências da Escola Atemporal. Uma biblioteca viva para experiencialistas.",
};

const tracks: Record<string, { name: string; kicker: string; inquiry: string; images: [string, string] }> = {
  "01": {
    name: "Princípios e Discernimento",
    kicker: "O essencial permanece",
    inquiry: "O que orienta nossas escolhas quando não existe resposta simples?",
    images: ["/capas-trilhas/equilibrio.webp", "/capas-trilhas/coerencia.webp"],
  },
  "02": {
    name: "Emoções e Autoconsciência",
    kicker: "Reconhecer para escolher",
    inquiry: "O que sentimos antes de decidir e como isso modifica nossas relações?",
    images: ["/capas-trilhas/emocoes.webp", "/capas-trilhas/encontro.webp"],
  },
  "03": {
    name: "Autoconhecimento e Hábitos",
    kicker: "Pequenas escolhas, grandes mudanças",
    inquiry: "Quais padrões repetimos sem perceber?",
    images: ["/capas-trilhas/autoconhecimento.webp", "/capas-trilhas/leitura.webp"],
  },
  "04": {
    name: "Confiança e Colaboração",
    kicker: "A sabedoria é coletiva",
    inquiry: "Que condições permitem construir com outras pessoas?",
    images: ["/capas-trilhas/roda.webp", "/capas-trilhas/encontro.webp"],
  },
  "05": {
    name: "Paradoxos da Liderança",
    kicker: "Sustentar a complexidade",
    inquiry: "Como encontrar direção em meio a tensões legítimas?",
    images: ["/capas-trilhas/escolhas.webp", "/capas-trilhas/equilibrio.webp"],
  },
  "06": {
    name: "Resultados e Legado",
    kicker: "O como também importa",
    inquiry: "O que permanece depois que a meta é alcançada?",
    images: ["/capas-trilhas/presenca.webp", "/capas-trilhas/legado.webp"],
  },
  "07": {
    name: "Letramento em IA",
    kicker: "Conferir antes de decidir",
    inquiry: "Que evidência você precisa conferir antes de assumir uma decisão?",
    images: ["/capas-trilhas/leitura.webp", "/capas-trilhas/onda.webp"],
  },
  "08": {
    name: "IA, automação e dados aplicados",
    kicker: "Da triagem à decisão",
    inquiry: "Se a triagem ficou mais rápida, como saber se quem pediu ajuda foi atendido?",
    images: ["/capas-trilhas/onda.webp", "/capas-trilhas/emocoes.webp"],
  },
  "09": {
    name: "Agilidade, flexibilidade e resiliência",
    kicker: "Rever o plano, sustentar a entrega",
    inquiry: "O que precisa continuar possível quando o plano muda?",
    images: ["/capas-trilhas/escolhas.webp", "/capas-trilhas/roda.webp"],
  },
  "10": {
    name: "Pensamento analítico e sistêmico",
    kicker: "Ler o indicador, investigar o processo",
    inquiry: "Se a primeira resposta chegou mais cedo, por que a fila continuou crescendo?",
    images: ["/capas-trilhas/leitura.webp", "/capas-trilhas/roda.webp"],
  },
  "11": {
    name: "Pensamento criativo",
    kicker: "Da leitura à primeira tentativa",
    inquiry: "Depois de ler sobre escuta, o que você pode experimentar na próxima reunião?",
    images: ["/capas-trilhas/escolhas.webp", "/capas-trilhas/encontro.webp"],
  },
  "12": {
    name: "Liderança e influência social",
    kicker: "Mobilizar pessoas, decidir com clareza",
    inquiry: "Mobilize pessoas em torno de um propósito, acolha perspectivas diferentes e transforme decisões em compromissos claros.",
    images: ["/capas-trilhas/roda.webp", "/capas-trilhas/escolhas.webp"],
  },
  "13": {
    name: "Curiosidade e aprendizagem contínua",
    kicker: "Perguntar, investigar, aprender",
    inquiry: "Transforme dúvidas em perguntas investigáveis, procure evidências e teste pequenas hipóteses para aprender com a prática.",
    images: ["/capas-trilhas/leitura.webp", "/capas-trilhas/escolhas.webp"],
  },
};

function gallery(number: string, photos: [string, string], title: string): TrailSlide[] {
  const entries = materials[number as keyof typeof materials];
  const slides: TrailSlide[] = [{ kind: "photo", image: photos[0], title }];
  if (entries) {
    const pdfs = entries.filter(item => item.kind === "pdf");
    const videos = entries.filter(item => item.kind === "video");
    for (let i = 0; i < Math.max(pdfs.length, videos.length); i++) {
      for (const item of [pdfs[i], videos[i]]) {
        if (item) slides.push({
          kind: item.kind === "pdf" ? "pdf" : "video",
          image: item.image, title: item.title, credit: item.credit,
        });
      }
    }
  }
  slides.push({ kind: "photo", image: photos[1], title });
  return slides;
}

const schoolArticles = [
  {
    type: "ARTIGO · ESCOLA ATEMPORAL",
    title: "O preço da coerência",
    desc: "Princípios, ética e escolhas que revelam quem somos quando ceder parece mais fácil.",
    image: "https://escolaatemporal.com.br/wp-content/uploads/2026/10/Principios-na-lideranca-etica-confianca-e-coerencia-nas-decisoes.png",
    href: "https://escolaatemporal.com.br/blog/principios-lideranca-preco-coerencia/",
    alt: "Imagem editorial da Escola Atemporal sobre princípios e coerência na liderança",
  },
  {
    type: "NOSSA FILOSOFIA",
    title: "Princípios Norteadores",
    desc: "O essencial permanece: discernimento, presença, responsabilidade e bem comum.",
    image: "https://escolaatemporal.com.br/wp-content/uploads/2026/08/2150526023.jpg",
    href: "https://escolaatemporal.com.br/hub-de-desenvolvimento-humano/principios-norteadores/",
    alt: "Fotografia publicada pela Escola Atemporal na página Princípios Norteadores",
  },
  {
    type: "NOSSA METODOLOGIA",
    title: "O resultado importa. O como também.",
    desc: "Escolhas virtuosas, hábitos coerentes e resultados que deixam um legado.",
    image: "https://escolaatemporal.com.br/wp-content/uploads/2026/09/ciclo-virtuoso.png",
    href: "https://escolaatemporal.com.br/hub-de-desenvolvimento-humano/nossa-metodologia/",
    alt: "Ilustração do Ciclo Virtuoso da Escola Atemporal",
  },
];

export default function HomePage() {
  return (
    <main className="biblioteca-home referencia-trilha01">
      <a className="skip-to-content" href="#trilhas">Ir para as trilhas</a>
      <header className="topbar">
        <BrandLogo />
        <HomeNavigation />
      </header>

      <section className="atemporal-masthead" aria-labelledby="home-title">
        <div className="atemporal-masthead-main">
          <div className="atemporal-masthead-content">
            <div className="atemporal-overline"><span className="square-dot" aria-hidden="true" /> BIBLIOTECA ATEMPORAL <span className="overline-divider">/</span> ACERVO EXPERIENCIALISTA</div>
            <h1 id="home-title">O QUE NÃO MUDA <span>QUANDO TUDO MUDA?</span></h1>
            <p className="atemporal-masthead-question">O essencial permanece. O aprendizado continua.</p>
            <p className="atemporal-masthead-description">Explore as 13 jornadas da Escola ou escolha uma das 19 trilhas temáticas para estudar individualmente ou em grupo.</p>
            <div className="atemporal-hero-actions">
              <Link href={THEMATIC_LOGIN} prefetch={false} className="primary">Trilhas temáticas <span aria-hidden="true">↗</span></Link>
              <Link href={THEMATIC_VIDEO_LOGIN} prefetch={false} className="outline">Vídeos das trilhas <span aria-hidden="true">↗</span></Link>
            </div>
            <div className="hero-quick-links">
              <a className="hero-account-link" href="#trilhas">Explorar jornadas <span aria-hidden="true">↓</span></a>
              <Link href="/entrar" className="hero-account-link">Acessar minha biblioteca <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
          <figure className="atemporal-masthead-visual school-real-hero">
            <img src="https://escolaatemporal.com.br/wp-content/uploads/2026/08/DSC9619-1024x681.jpg" width="1000" height="667" alt="Participantes da Escola Atemporal em uma experiência coletiva de aprendizagem" fetchPriority="high" decoding="async"/>
            <figcaption>EXPERIÊNCIAS REAIS · ESCOLA ATEMPORAL</figcaption>
          </figure>
        </div>
        <div className="atemporal-masthead-bottom">
          <span>UM ACERVO PARA PERGUNTAS QUE VALEM A PENA</span>
          <span>01 — {TRAIL_COUNT} <span aria-hidden="true">↘</span></span>
        </div>
      </section>

      <section className="atemporal-statement" aria-label="Proposta da Biblioteca">
        <div className="atemporal-container statement-grid">
          <div className="statement-heading">
            <span className="eyebrow dark">POR QUE EXISTE</span>
            <h2>Não é apenas sobre <span>aprender.</span> É sobre o que fazemos com isso.</h2>
          </div>
          <div className="statement-copy">
            <p>Na Escola Atemporal, o conhecimento não termina na leitura. Ele encontra significado nas conversas, nas decisões e nos hábitos que transformam a maneira como vivemos e colaboramos.</p>
          </div>
        </div>
      </section>

      <section className="atemporal-journeys" id="trilhas" aria-labelledby="catalogo-titulo">
        <div className="atemporal-container">
          <div className="atemporal-section-heading">
            <div><span className="eyebrow dark">PERCURSOS DE INVESTIGAÇÃO · 01 — {TRAIL_COUNT}</span><h2 id="catalogo-titulo">Treze trilhas.<br/><span>Múltiplas perspectivas.</span></h2></div>
            <p>Temas que se conectam e se desdobram em textos, vídeos, referências e perguntas para a vida real. Conheça os temas de cada trilha. O acesso ao conteúdo integral é individual e depende das permissões de cada participante.</p>
          </div>
          <div className={shelf.grid}>
            {catalog.items.map((item) => {
              const track = tracks[item.track];
              const journey = LEARNING_TRAILS.find(trail => trail.number === item.track);
              return (
                <TrailCover key={item.id} number={item.track} slides={gallery(item.track, track.images, track.name)}>
                  <div className={shelf.copy}>
                    <h3>{track.name}</h3>
                    <span className={shelf.kicker}>{track.kicker}</span>
                    <p>{track.inquiry}</p>
                    {journey ? (
                      <Link className={shelf.action} href={`/trilhas/${journey.slug}`}
                        aria-label={`Explorar trilha ${item.track} — ${track.name}`}>
                        Explorar trilha <span className={shelf.arrow} aria-hidden="true">↗</span>
                      </Link>
                    ) : <span className={shelf.action}>Conteúdo em preparação</span>}
                  </div>
                </TrailCover>
              );
            })}
          </div>
          <div className="atemporal-new-track legacy-launch">
            <div>
              <span className="atemporal-new-track-label">RECÉM-PUBLICADA · TRILHA 13</span>
              <h3>CURIOSIDADE E APRENDIZAGEM <em>CONTÍNUA.</em></h3>
              <p>Transforme dúvidas em perguntas investigáveis, procure evidências e teste pequenas hipóteses para aprender com a prática.</p>
            </div>
            <Link href="/trilhas/curiosidade-e-aprendizagem-continua" className="primary">Explorar a Trilha 13 <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
      </section>

      <section className="atemporal-feature" aria-labelledby="feature-title">
        <div className="atemporal-feature-image">
          <img src="https://escolaatemporal.com.br/wp-content/uploads/2026/08/DSC9502-1024x681.jpg" alt="Facilitadora da Escola Atemporal conduzindo uma experiência de aprendizagem com participantes" width="1100" height="800" loading="lazy" />
          <span>01 / {TRAIL_COUNT} · PRIMEIRA TRILHA</span>
        </div>
        <div className="atemporal-feature-content">
          <span className="eyebrow">EXPERIÊNCIA EM DESTAQUE</span>
          <h2>O essencial <span>permanece.</span></h2>
          <p className="feature-lead">Princípios e Discernimento</p>
          <p>Em tempos de pressão e mudanças, o desafio não é apenas chegar ao resultado. É reconhecer quais valores precisam atravessar nossas decisões.</p>
          <div className="atemporal-feature-data"><span>08 LEITURAS DA ESCOLA</span><span>17 LIVROS E MATERIAIS</span><span>03 VÍDEOS</span><span>01 CADERNO INTERATIVO</span></div>
          <Link href="/trilhas/principios-e-discernimento" className="primary">Entrar na Trilha 01 <span aria-hidden="true">↗</span></Link>
        </div>
      </section>

      <section className="atemporal-sources" id="fontes">
        <div className="atemporal-container">
          <div className="atemporal-section-heading">
            <div><span className="eyebrow dark">CONTEÚDOS DA NOSSA ESCOLA</span><h2>Ideias que <span>continuam.</span></h2></div>
            <p>A Biblioteca se constrói a partir de reflexões e materiais já publicados pela Escola Atemporal, sempre apontando para as fontes originais.</p>
          </div>
          <div className="atemporal-source-grid">
            {schoolArticles.map((article) => <article key={article.href} className="atemporal-source-card">
              <a className="source-card-figure" href={article.href} target="_blank" rel="noopener noreferrer" aria-label={`Abrir fonte: ${article.title}`}>
                <img src={article.image} alt={article.alt} loading="lazy" />
                <span className="source-card-open">Abrir fonte <span aria-hidden="true">↗</span></span>
              </a>
              <div className="source-card-copy"><span className="eyebrow dark">{article.type}</span><h3>{article.title}</h3><p>{article.desc}</p><a href={article.href} target="_blank" rel="noopener noreferrer">Ler na Escola Atemporal <span aria-hidden="true">↗</span></a></div>
            </article>)}
          </div>
        </div>
      </section>

      <section className="atemporal-manifesto">
        <div className="atemporal-container">
          <span className="eyebrow">A FILOSOFIA QUE NOS MOVE</span>
          <h2>Profundidade <span>com simplicidade.</span></h2>
          <div className="atemporal-values">
            <div><h3>O ESSENCIAL PERMANECE</h3><p>Reconhecer o que não pode se perder, mesmo quando o contexto exige mudança.</p></div>
            <div><h3>A SABEDORIA É COLETIVA</h3><p>Ampliar o repertório pela escuta e pelo encontro entre perspectivas.</p></div>
            <div><h3>PEQUENAS ESCOLHAS, GRANDES LEGADOS</h3><p>Levar princípios para os gestos, as relações e as decisões do cotidiano.</p></div>
          </div>
          <a className="manifesto-source" href="https://escolaatemporal.com.br/hub-de-desenvolvimento-humano/principios-norteadores/" target="_blank" rel="noopener noreferrer">Conheça os Princípios Norteadores da Escola ↗</a>
        </div>
      </section>

      <section className="atemporal-cta">
        <div className="atemporal-container atemporal-cta-inner">
          <div><span className="eyebrow dark">UM ESPAÇO PARA CONTINUAR</span><h2>Seu percurso <span>continua aqui.</span></h2><p>Conheça os percursos apresentados nesta página. Para estudar, registrar reflexões e acompanhar seu progresso, entre na área de acesso individual.</p></div>
          <Link href="/entrar" className="primary">Conhecer a área de acesso <span aria-hidden="true">↗</span></Link>
        </div>
      </section>
      <footer className="atemporal-footer"><div className="atemporal-container"><span>© Escola Atemporal · Biblioteca Atemporal</span><a href="https://escolaatemporal.com.br/" target="_blank" rel="noopener noreferrer">Visitar a Escola Atemporal ↗</a><span>Curadoria pública · Sem materiais restritos</span></div></footer>
    </main>
  );
}
