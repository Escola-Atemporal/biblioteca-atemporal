"use client";

import type { StudyBulletin as Bulletin } from "../../lib/guided-course";
import StudyBulletin from "./StudyBulletin";
import Link from "next/link";
import { useState } from "react";
import { saveWorksheet } from "../painel/caderno/individual-actions";
import styles from "./guided-study.module.css";

type Props = { slug: string; step: string; title: string; initial: string; available: boolean; feedback: string[]; check: string; bulletin?: Bulletin };

export default function IndividualWorksheet({slug, step, title, initial, available, feedback, check, bulletin}: Props) {
  const [answer, setAnswer] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const ready = Boolean(answer.trim());

  async function save() {
    if (busy || !ready) return;
    setBusy(true);
    setMessage("");
    try {
      const error = await saveWorksheet(slug, step, saved, answer);
      if (error) setMessage(error);
      else { setSaved(answer); setMessage("Resposta salva no seu caderno."); }
    } catch { setMessage("O caderno não respondeu. Sua resposta continua aqui. Tente salvar novamente ou baixe uma cópia."); }
    finally { setBusy(false); }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([[title, answer].join("\n\n")], {type: "text/plain;charset=utf-8"}));
    const link = document.createElement("a");
    link.href = url; link.download = slug + "-" + step + ".txt"; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <div className={styles.worksheet}>
    <label>Minha resposta<textarea rows={6} maxLength={8000} value={answer}
      onChange={event => { setAnswer(event.target.value); setMessage(""); }} /></label>
    <p>Escreva sua tentativa para abrir o comentário. Você pode revisar o texto e salvá-lo no seu caderno.</p>
    {bulletin && <StudyBulletin bulletin={bulletin} ready={ready} id={step + "-boletim"}/> }
    <div className={styles.soloActions}>
      <button type="button" aria-expanded={shown} aria-controls={step + "-comentario"}
        onClick={() => setShown(!shown)} disabled={!ready && !shown}>{shown ? "Recolher comentário" : "Conferir meu raciocínio"}</button>
      <button type="button" onClick={save} disabled={!available || !ready || busy || saved === answer}>
        {busy ? "Salvando…" : "Salvar no meu caderno"}</button>
      <button type="button" className={styles.textButton} disabled={!ready} onClick={download}>Baixar resposta</button>
    </div>
    <p role="status" aria-live="polite">{message || (!available ? "O caderno está indisponível. Você pode baixar sua resposta." : saved === answer && saved ? "Resposta salva no seu caderno." : ready ? "Há alterações por salvar." : "")}</p>
    <div id={step + "-comentario"} className={styles.case} hidden={!shown}>
      <h4>Compare com sua resposta</h4>{feedback.map(text => <p key={text}>{text}</p>)}
      <p><strong>Antes de seguir. </strong>{check}</p>
    </div>
    <Link href="/painel/caderno" target="_blank" rel="noopener noreferrer">Abrir meu caderno em outra aba ↗</Link>
  </div>;
}
