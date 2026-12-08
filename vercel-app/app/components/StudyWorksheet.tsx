"use client";

import { useState } from "react";
import StudyBulletin from "./StudyBulletin";
import type { StudyBulletin as Bulletin } from "../../lib/guided-course";
import styles from "./guided-study.module.css";

type Props = { courseTitle: string; filePrefix: string; title: string; id: string; questions: string[]; bulletin?: Bulletin };

export default function StudyWorksheet({ courseTitle, filePrefix, title, id, questions, bulletin }: Props) {
  const [answers, setAnswers] = useState<string[]>(() => questions.map(() => ""));

  function download() {
    const entries = questions.map((question, i) => question + "\n" + (answers[i].trim() || "Em aberto"));
    const content = ["Biblioteca Atemporal | " + courseTitle, title, ...entries].join("\n\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filePrefix + "_" + id + ".txt";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <div className={styles.worksheet}>
    <p>Escreva aqui e baixe suas respostas antes de sair. Elas ficam nesta página enquanto você trabalha.</p>
    {questions.map((question, i) => <div key={question}><label>
      {question}
      <textarea rows={3} value={answers[i]} onChange={event => {
        const value = event.target.value;
        setAnswers(previous => previous.map((answer, index) => index === i ? value : answer));
      }} />
    </label>{i === 0 && bulletin && <StudyBulletin bulletin={bulletin} ready={Boolean(answers[0].trim())} id={id + "-boletim"} />}</div>)}
    <button type="button" onClick={download} disabled={!answers.some(answer => answer.trim())}>Baixar minhas respostas</button>
  </div>;
}
