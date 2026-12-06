import Link from "next/link";

export const metadata = {
  title: "Página não encontrada | Biblioteca Atemporal",
  robots: { index: false, follow: false },
};

export default function NotFoundPage() {
  return (
    <main className="atemporal-status-shell" id="conteudo">
      <div className="atemporal-status-panel">
        <span className="atemporal-status-eyebrow">BIBLIOTECA ATEMPORAL / NAVEGAÇÃO</span>
        <p className="atemporal-status-code" aria-hidden="true">404</p>
        <h1>Esta página não foi encontrada.</h1>
        <p>O endereço pode ter mudado ou estar incorreto. Você pode retomar a navegação pela Biblioteca.</p>
        <div className="atemporal-status-actions">
          <Link href="/">Explorar a Biblioteca</Link>
          <Link href="/entrar">Minha área de acesso</Link>
        </div>
      </div>
    </main>
  );
}
