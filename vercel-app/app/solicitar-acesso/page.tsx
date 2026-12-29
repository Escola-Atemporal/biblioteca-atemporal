import LibraryHeader from "../components/LibraryHeader";
import Link from "next/link";
import AccessRequestForm from "./AccessRequestForm";
import {emailConfigured} from "../../lib/email";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Solicitar acesso | Biblioteca Atemporal",
  description: "Solicitação de participação na comunidade de aprendizagem da Escola Atemporal.",
  robots: { index: false, follow: false },
};

export default function AccessRequestPage() {
  return (
    <main className="login-atm request-atm-page">
      <LibraryHeader publicPage account>
        <nav aria-label="Navegação">
          <Link href="/entrar">Já tenho acesso</Link>
          <Link href="/">Voltar à Biblioteca</Link>
        </nav>
      </LibraryHeader>
      <div className="request-atm-layout">
        <section className="request-atm-form-panel" aria-labelledby="request-atm-form-heading">
          <div className="request-atm-form-inner">
            <span className="login-atm-form-eyebrow">PARTICIPAÇÃO NA BIBLIOTECA</span>
            <h1 id="request-atm-form-heading">Solicitar acesso</h1>
            {emailConfigured
              ? <><p>Seu pedido será avaliado pela administração. Você só precisará criar a senha após a aprovação.</p><AccessRequestForm /></>
              : <div className="login-atm-notice" role="status">
                  <p>O formulário está pausado. Se já recebeu um convite, use o link individual. Para solicitar um convite, informe seu nome e e-mail à Escola.</p>
                  <a href="mailto:jen@escolaatemporal.com.br?subject=Biblioteca%20Atemporal%20-%20Solicitar%20convite">Pedir convite por e-mail ↗</a>
                </div>}
            <Link href="/entrar" className="login-atm-back">← Já tenho convite ou conta ativa</Link>
          </div>
        </section>
        <section className="request-atm-context" aria-labelledby="request-atm-heading">
          <span className="login-atm-eyebrow">BIBLIOTECA ATEMPORAL / EXPERIENCIALISTAS</span>
          <div>
            <h2 id="request-atm-heading">Aprender também é <em>construir juntos.</em></h2>
            <p>A Biblioteca é um espaço para ampliar repertórios, trocar experiências e refletir sobre as escolhas que orientam nossas relações, projetos e lideranças.</p>
          </div>
          <span className="request-atm-context-foot">A participação é analisada individualmente pela equipe da Escola Atemporal.</span>
        </section>
      </div>
    </main>
  );
}
