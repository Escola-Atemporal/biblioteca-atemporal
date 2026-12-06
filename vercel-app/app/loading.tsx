/** Shared fallback used by Next.js while loading route segments. */
export default function LoadingPage() {
  return (
    <main className="atemporal-status-shell" aria-busy="true">
      <div className="atemporal-status-panel" role="status" aria-live="polite">
        <span className="atemporal-status-eyebrow">BIBLIOTECA ATEMPORAL / APRENDIZAGEM</span>
        <h1>Preparando sua experiência.</h1>
        <p>Carregando conteúdo da Biblioteca Atemporal.</p>
      </div>
    </main>
  );
}
