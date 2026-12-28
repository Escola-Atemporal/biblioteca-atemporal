import type { ReactNode } from "react";
import Link from "next/link";
import { THEMATIC_PATH, TRAIL_COUNT } from "../../lib/learning-progress";
import LibraryHeader from "./LibraryHeader";
import TrailNavigation from "./TrailNavigation";

type Action = { id: string; label: string };
type Picture = { src: string; alt: string; width: number; height: number; caption: string; photograph?: boolean };

type Props = {
  number: string;
  collection?: { href: string; name: string; count: number };
  title: ReactNode;
  question: string;
  introduction: string;
  picture: Picture;
  facts: string[];
  formatLink?: { href: string; label: string };
  start: Action;
  resources: Action;
  media?: Action;
  sections: Action[];
  closing: { title: ReactNode; text: string };
  credit: string;
  children: ReactNode;
  className?: string;
};

/** Shared editorial layout from Princípios e Discernimento. Authorization stays in the route. */
export default function LearningTrail({
  number, title, question, introduction, picture, facts, start, resources, media, sections,
  closing, credit, children, className = "", formatLink, collection,
}: Props) {
  return <main className={`learning-page circulo-inspired ${className}`.trimEnd()} id="topo">
    <a className="skip-to-content" href={"#" + sections[0].id}>Ir para o conteúdo da trilha</a>
    <LibraryHeader>
      <nav aria-label="Navegação principal da trilha">
        {collection?.href !== THEMATIC_PATH && (
          <Link href={collection?.href ?? "/#trilhas"}>{collection?.name ?? "Todas as trilhas"}</Link>
        )}
        <Link href="/painel" className="nav-login">Meu painel ↗</Link>
      </nav>
    </LibraryHeader>
    <section className="learning-hero" aria-labelledby="titulo-trilha">
      <div className="learning-wrap">
        <div className="learning-hero-copy">
          <div className="learning-crumb"><Link href={collection?.href ?? "/"}>{collection?.name ?? "Biblioteca"}</Link> <span>/</span> Trilha {number}</div>
          <span className="eyebrow">{collection ? "RITMO EA" : "JORNADA DE INVESTIGAÇÃO"} · {number} / {collection?.count ?? TRAIL_COUNT}</span>
          <h1 id="titulo-trilha">{title}</h1>
          <p className="learning-lead">{question}</p>
          <p className="learning-intro">{introduction}</p>
          <div className="learning-hero-links">
            <a className="primary" href={"#" + start.id}>{start.label} <span aria-hidden="true">↗</span></a>
            <a className="outline" href={"#" + resources.id}>{resources.label} <span aria-hidden="true">↓</span></a>
            {media && <a className="outline" href={"#" + media.id}>{media.label} <span aria-hidden="true">↓</span></a>}
            {formatLink && <Link className="outline" href={formatLink.href}>{formatLink.label} <span aria-hidden="true">↗</span></Link>}
          </div>
        </div>
        <div className="learning-hero-picture" data-photograph={picture.photograph || undefined}>
          <img src={picture.src} width={picture.width} height={picture.height} alt={picture.alt}
            fetchPriority="high" loading="eager" decoding="async" />
          <span className="learning-hero-picture-label">{picture.caption}</span>
        </div>
        <div className="learning-facts">{facts.map(fact => <span key={fact}>{fact}</span>)}</div>
      </div>
    </section>

    <TrailNavigation className="learning-nav" label="Seções da trilha" sections={sections} />
    {children}

    <section className="learning-end"><div className="learning-wrap">
      <span className="eyebrow">A INVESTIGAÇÃO CONTINUA</span>
      <h2>{closing.title}</h2><p>{closing.text}</p>
      <Link href={collection?.href ?? "/#trilhas"} className="primary light">Voltar ao catálogo de trilhas ↗</Link>
    </div></section>
    <footer><span>© Escola Atemporal · Biblioteca Atemporal</span>
      <a className="learning-top-link" href="#topo">↑ Voltar ao início</a><span>Trilha {number} · {credit}</span>
    </footer>
  </main>;
}

export function TrailSteps({ title, description, steps, eyebrow = "PERCURSO DE ESTUDO" }: {
  eyebrow?: string;
  title: ReactNode;
  description: string;
  steps: { title: string; body: string; action?: Action }[];
}) {
  return <section id="percurso" className="learning-section learning-muted trail-path">
    <div className="learning-wrap">
      <div className="learning-section-header"><div>
        <span className="eyebrow dark">{eyebrow}</span><h2>{title}</h2>
      </div><p>{description}</p></div>
      <div className="learning-steps">{steps.map((step, i) => <article key={step.action?.id ?? step.title} className={step.action ? "trail-linked-step" : undefined}>
        <span>{String(i + 1).padStart(2, "0")}</span><h3>{step.title}</h3><p>{step.body}</p>
        {step.action && <a className="trail-step-action" href={"#" + step.action.id}>{step.action.label} ↗</a>}
      </article>)}</div>
    </div>
  </section>;
}
