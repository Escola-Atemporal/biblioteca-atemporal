import LibraryHeader from "../components/LibraryHeader";
import Link from "next/link";
import RecoveryForm from "./RecoveryForm";
import {emailConfigured} from "../../lib/email";

export const dynamic="force-dynamic";
export const metadata={title:"Recuperar senha | Biblioteca Atemporal",robots:{index:false,follow:false},referrer:"no-referrer"};

export default function RecoverPage(){
 return(
  <main className="login-atm">
    <LibraryHeader publicPage account><nav><Link href="/entrar">Voltar ao login</Link></nav></LibraryHeader>
    <div className="admin-atm-activation">
      <section className="admin-atm-activation-panel" aria-labelledby="recover-title">
        <span className="admin-atm-eyebrow">ESCOLA ATEMPORAL · SEGURANÇA</span>
        <h1 id="recover-title">Recuperar <em>seu acesso.</em></h1>
        {emailConfigured
          ? <><p>Informe seu e-mail cadastrado. Confira também a pasta de spam. Se a mensagem não chegar em 15 minutos, solicite ajuda à administração.</p><RecoveryForm/></>
          : <div className="login-atm-notice" role="status">
              <p>A recuperação automática está pausada. Peça à administração da Escola um link individual de recuperação pelo seu e-mail cadastrado.</p>
              <p>O link vale por 60 minutos e só pode ser usado uma vez. Nunca envie sua senha.</p>
              <a href="mailto:jen@escolaatemporal.com.br?subject=Biblioteca%20Atemporal%20-%20Recuperar%20acesso">Pedir ajuda por e-mail ↗</a>
            </div>}
        <Link href="/entrar" className="admin-atm-back">← Voltar para entrar</Link>
      </section>
    </div>
  </main>
 );
}
