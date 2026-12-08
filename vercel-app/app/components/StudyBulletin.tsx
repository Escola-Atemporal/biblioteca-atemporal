"use client";

import { useState } from "react";
import type { StudyBulletin as Bulletin } from "../../lib/guided-course";
import styles from "./guided-study.module.css";

export default function StudyBulletin({bulletin, ready, id}: {bulletin: Bulletin; ready: boolean; id: string}) {
  const [open, setOpen] = useState(false);
  return <div className={styles.case}>
    <p>Registre sua primeira decisão antes de consultar a atualização.</p>
    <button type="button" disabled={!ready && !open} aria-expanded={open} aria-controls={id}
      onClick={() => setOpen(!open)}>{open ? "Recolher boletim" : bulletin.title}</button>
    <p id={id} hidden={!open}>{bulletin.text}</p>
  </div>;
}
