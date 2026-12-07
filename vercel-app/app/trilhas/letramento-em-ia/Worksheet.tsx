"use client";

import { useState } from "react";
import styles from "./trilha.module.css";

type Props = { title: string; id: string; questions: string[] };

export default function Worksheet({ title, id, questions }: Props) {
  const [answers, setAnswers] = useState<string[]>(() => questions.map(() => ""));

  function download() {
    const entries = questions.map((question, i) => question + "\n" + (answers[i].trim() || "Em aberto"));
    const content = ["Biblioteca Atemporal | Letramento em IA", title, ...entries].join("\n\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "Letramento_em_IA_" + id + ".txt";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <div className={styles.worksheet}>
    <p>Escreva aqui e baixe suas respostas antes de sair. Elas ficam nesta página enquanto você trabalha.</p>
    {questions.map((question, i) => <label key={question}>
      {question}
      <textarea rows={3} value={answers[i]} onChange={event => {
        const value = event.target.value;
        setAnswers(previous => previous.map((answer, index) => index === i ? value : answer));
      }} />
    </label>)}
    <button type="button" onClick={download} disabled={!answers.some(answer => answer.trim())}>Baixar minhas respostas</button>
  </div>;
}
