"use client";

import { useState } from "react";
import styles from "./trail-shelf.module.css";

export default function TrailCover({ number, images }: {
  number: string;
  images: readonly [string, string];
}) {
  const [alternate, setAlternate] = useState(false);

  return (
    <div className={styles.cover} data-alternate={alternate}>
      {images.map((src, index) => (
        <img key={src} className={index === 0 ? styles.first : styles.second}
          src={src} alt="" width={800} height={450} loading="lazy" decoding="async" />
      ))}
      <span className={styles.number}>Trilha {number}</span>
      <button type="button" className={styles.switcher}
        aria-label={`Alternar imagem da trilha ${number}`} aria-pressed={alternate}
        onClick={() => setAlternate(current => !current)}>
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor"
          strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="7" y="4" width="13" height="12" rx="2" />
          <path d="m8 13 3-3 3 2 2-2 3 3M4 8v10a2 2 0 0 0 2 2h10" />
        </svg>
      </button>
    </div>
  );
}
