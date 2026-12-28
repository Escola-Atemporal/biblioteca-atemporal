import Link from "next/link";
import LibraryHeader from "./components/LibraryHeader";

export default function NotFound() {
  return (
    <main className="login-atm">
      <LibraryHeader publicPage account />
      <div className="admin-atm-activation">
        <section className="admin-atm-activation-panel">
          <span className="admin-atm-eyebrow">Biblioteca Atemporal</span>
          <h1>Página não encontrada</h1>
          <p>Confira o endereço ou volte à página inicial da Biblioteca.</p>
          <Link className="admin-atm-primary" href="/">Voltar ao início</Link>
        </section>
      </div>
    </main>
  );
}
