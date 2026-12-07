"use client";

import Link from "next/link";

/** Generic error boundary; intentionally never renders error.message or stack traces. */
export default function ErrorPage({ reset }: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="atemporal-status-shell" id="conteudo">
      <div className="atemporal-status-panel" role="alert">
        <span className="atemporal-status-eyebrow">BIBLIOTECA ATEMPORAL / CONTINUIDADE</span>
        <h1>Não foi possível carregar esta página.</h1>
        <p>Ocorreu uma falha temporária. Seu acesso e seus registros não foram alterados por esta tela.</p>
        <div className="atemporal-status-actions">
          <button type="button" onClick={() => reset()}>Tentar novamente</button>
          <Link href="/">Voltar à Biblioteca</Link>
        </div>
      </div>
    </main>
  );
}
