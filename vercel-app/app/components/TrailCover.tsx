"use client";

import { useState, type ReactNode } from "react";
import styles from "./trail-shelf.module.css";

export type TrailSlide = {
  kind: "photo" | "pdf" | "video";
  image: string | null;
  title: string;
  credit?: string;
};

function Slide({ slide, active }: { slide: TrailSlide; active: boolean }) {
  const [failed, setFailed] = useState(false);
  const hasImage = slide.image && !failed;
  return (
    <div className={styles.frame} data-kind={slide.kind} data-active={active} aria-hidden="true">
      {hasImage && <img src={slide.image!} alt="" decoding="async"
        loading={slide.kind === "photo" ? "lazy" : "eager"} onError={() => setFailed(true)} />}
      {slide.kind !== "photo" && (
        <div className={styles.caption} data-no-image={!hasImage}>
          <span>{slide.kind === "pdf" ? (hasImage ? "PDF" : "Ficha do PDF") : "Vídeo"}</span>
          <strong title={slide.title}>{slide.title}</strong>
          {slide.credit && <small>{slide.credit}</small>}
        </div>
      )}
    </div>
  );
}

export default function TrailCover({ number, slides, children }: {
  number: string;
  slides: readonly TrailSlide[];
  children: ReactNode;
}) {
  const [position, setPosition] = useState({ current: 0, previous: 0 });
  const current = slides[position.current];
  function move(step: number) {
    setPosition(p => ({ previous: p.current, current: (p.current + step + slides.length) % slides.length }));
  }
  function preview() {
    if (slides.length > 1) setPosition(p => p.current === 0 ? { previous: 0, current: 1 } : p);
  }
  function reset() {
    setPosition(p => p.current === 0 ? p : { previous: p.current, current: 0 });
  }

  return (
    <article className={styles.card} data-track={number}
      onPointerEnter={e => { if (e.pointerType === "mouse") preview(); }}
      onPointerLeave={e => { if (e.pointerType === "mouse" && !e.currentTarget.contains(document.activeElement)) reset(); }}
      onFocus={e => { if (!e.currentTarget.contains(e.relatedTarget) && e.target.matches(":focus-visible")) preview(); }}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget) && !e.currentTarget.matches(":hover")) reset(); }}>
      <div className={styles.cover}>
        {[...new Set([position.previous, position.current])].map(index =>
          <Slide key={index} slide={slides[index]} active={index === position.current} />
        )}
      </div>
      <div className={styles.galleryBar}>
        <span className={styles.number}>Trilha {number}</span>
        <div className={styles.controls} role="group" aria-label={`Capas da trilha ${number}`}
          onKeyDown={e => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              move(e.key === "ArrowLeft" ? -1 : 1);
            }
          }}>
          <button type="button" aria-label={`Capa anterior da trilha ${number}`} onClick={() => move(-1)}>‹</button>
          <span aria-hidden="true">{position.current + 1} / {slides.length}</span>
          <button type="button" aria-label={`Próxima capa da trilha ${number}`} onClick={() => move(1)}>›</button>
        </div>
        <span className={styles.announcement} role="status" aria-atomic="true">
          {position.current + 1} de {slides.length}. {current.kind === "video" ? "Vídeo. " : current.kind === "pdf" ? "PDF. " : ""}{current.title}
        </span>
      </div>
      {children}
    </article>
  );
}
