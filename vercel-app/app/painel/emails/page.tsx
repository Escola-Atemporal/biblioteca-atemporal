import { can } from "../../../lib/permissions";
import LibraryHeader from "../../components/LibraryHeader";
import Link from "next/link";
import {redirect} from "next/navigation";
import {auth,signOut} from "../../../auth";
import {roleForEmailAsync} from "../../../lib/access";
import {dbQuery,databaseConfigured} from "../../../lib/database";
import {mailStateSql,emailConfigured,emailProviderConfigured} from "../../../lib/email";
import RetryEmails from "./RetryEmails";

export const dynamic="force-dynamic";
export const metadata={title:"E-mails transacionais | Escola Atemporal",robots:{index:false,follow:false}};

type MailRow={id:string;kind:string;recipient:string;subject:string;status:string;attempts:number;last_error:string|null;created_at:string;sent_at:string|null};
type Counter={status:string;total:number};
const names:Record<string,string>={
  request_received:"Recebimento de solicitação",request_admin:"Aviso à administração",
  invitation:"Convite de ativação",request_rejected:"Decisão da solicitação",
  account_activated:"Acesso ativado",password_reset:"Recuperação de senha",
  password_changed:"Senha alterada",access_status:"Situação da conta",role_changed:"Perfil alterado",
};
export default async function EmailAdminPage(){
 const session=await auth();
 if(!session?.user?.email)redirect("/entrar");
 if(!can(await roleForEmailAsync(session.user.email),"emails:manage"))redirect("/painel");
 let mails:MailRow[]=[];
 let totals:Counter[]=[];
 let failed=false;
 if(databaseConfigured){
  try{
   [mails,totals]=await Promise.all([
    dbQuery<MailRow>(
      `SELECT id,kind,recipient,subject,${mailStateSql} AS status,attempts,last_error,
        created_at::text,sent_at::text
       FROM biblioteca_email_outbox o ORDER BY created_at DESC LIMIT 80`,
    ),
    dbQuery<Counter>(
      `SELECT ${mailStateSql} AS status,count(*)::integer AS total FROM biblioteca_email_outbox o GROUP BY 1`,
    ),
   ]);
  }catch{failed=true;}
 }
 return(
  <main className="admin-atm-page">
   <LibraryHeader account>
    <nav><Link href="/painel/usuarios">Pessoas e convites</Link>
     <form action={async()=>{"use server";await signOut({redirectTo:"/entrar"});}}>
      <button className="dashboard-atm-logout" type="submit">Sair ↗</button>
     </form>
    </nav>
   </LibraryHeader>
   <section className="admin-atm-hero">
    <div className="admin-atm-container">
     <span className="admin-atm-eyebrow">ESCOLA ATEMPORAL · COMUNICAÇÕES</span>
     <h1>E-mails <em>transacionais.</em></h1>
     <p>Convites, confirmações e recuperação de senha enviados automaticamente conforme o andamento das solicitações.</p>
     <div className="admin-atm-facts">
      <span><strong>{totals.reduce((n,row)=>n+Number(row.total),0)}</strong> mensagens registradas</span>
      <span><strong>{totals.find(r=>r.status==="sent")?.total??0}</strong> aceitas pelo provedor</span>
      <span><strong>{totals.filter(r=>!["sent","expired","review"].includes(r.status)).reduce((n,r)=>n+Number(r.total),0)}</strong> aguardando ou com erro</span>
      <span><strong>{totals.find(r=>r.status==="expired")?.total??0}</strong> fora do prazo</span>
      <span><strong>{totals.find(r=>r.status==="review")?.total??0}</strong> para conferir</span>
     </div>
    </div>
   </section>
   <div className="admin-atm-container admin-atm-main">
    <section className="email-atm-config" aria-labelledby="email-ready">
     <span className="admin-atm-eyebrow">SITUAÇÃO DO REMETENTE</span>
     <h2 id="email-ready">{emailConfigured?"Envio de acesso liberado":emailProviderConfigured?"Remetente configurado · em validação":"Configuração do remetente pendente"}</h2>
     <p>{emailConfigured
       ?"O envio de mensagens de acesso está habilitado. Acompanhe a aceitação das mensagens e confirme entregas em caixas reais."
       :emailProviderConfigured
        ?"Os dados do remetente estão cadastrados. Antes de abrir as solicitações, envie um teste para seu e-mail, confirme o recebimento e somente depois autorize BIBLIOTECA_EMAIL_ENABLED=true no Render. Credenciais configuradas não liberam cadastros."
        :"Configure uma conta Google autorizada para envio pela API do Gmail no Render: GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN e GMAIL_FROM_EMAIL. Habilite Gmail API e OAuth com escopo gmail.send. Até o teste de recebimento, convites e solicitações permanecem bloqueados."}</p>
     {!emailProviderConfigured?
       <div className="admin-atm-feedback" style={{marginTop:18}}>
        <strong>Diagnóstico das variáveis no Render</strong>
        <p>Verifique os nomes e a presença dos valores, sem compartilhar credenciais.</p>
        <ul>
         {([
          ["GMAIL_CLIENT_ID",Boolean(process.env.GMAIL_CLIENT_ID?.trim())],
          ["GMAIL_CLIENT_SECRET",Boolean(process.env.GMAIL_CLIENT_SECRET?.trim())],
          ["GMAIL_REFRESH_TOKEN",Boolean(process.env.GMAIL_REFRESH_TOKEN?.trim())],
          ["GMAIL_FROM_EMAIL",Boolean(process.env.GMAIL_FROM_EMAIL?.trim())],
          ["AUTH_SECRET",Boolean(process.env.AUTH_SECRET?.trim())],
         ] as [string,boolean][]).map(([key,present])=>(
          <li key={key}><code>{key}</code>: {present?"Configurada":"Pendente"}</li>
         ))}
        </ul>
        <p>Após adicionar ou corrigir as variáveis, salve no Render e aguarde o novo deployment. Os valores secretos nunca são exibidos aqui.</p>
       </div>:null}
     {emailProviderConfigured?<RetryEmails enabled={emailConfigured}/>:null}
    </section>
    <section className="admin-atm-people" aria-labelledby="outbox-title">
     <div className="admin-atm-section-head">
      <div><span className="admin-atm-eyebrow">ACOMPANHAMENTO</span><h2 id="outbox-title">Mensagens recentes.</h2></div>
      <p>O reenvio respeita os intervalos e o limite de oito tentativas. Mensagens com 24 horas ou mais, links inválidos e testes ficam fora do lote. Confira entregas incertas no Gmail. Os status indicam aceitação pelo serviço, não comprovam leitura ou chegada à caixa de entrada. Links únicos e senhas não aparecem neste painel.</p>
     </div>
     {failed?<p className="admin-atm-feedback admin-atm-failure">Não foi possível consultar a fila de mensagens.</p>
     :mails.length ? (
      <div className="admin-atm-table-wrap">
       <table className="admin-atm-table">
        <thead><tr><th scope="col">Mensagem</th><th scope="col">Destinatário</th><th scope="col">Situação</th><th scope="col">Tentativas</th></tr></thead>
        <tbody>{mails.map(m=>(
         <tr key={m.id}>
          <td><strong>{names[m.kind]??m.kind}</strong><span>{m.subject}</span></td>
          <td>{m.recipient}</td>
          <td><span className={`email-atm-status ${m.status==="sent"?"is-sent":""}`}>{m.status==="expired"?"Fora do prazo":m.status==="review"?"Conferir no Gmail":m.status==="sent"?"Aceito":m.status==="failed"?"Falha":m.status==="sending"?"Em processamento":emailConfigured?"Aguardando":"Envio pausado"}</span>
           {m.last_error&&<small className="email-atm-error">{m.last_error}</small>}
          </td>
          <td>{m.attempts}</td>
         </tr>
        ))}</tbody>
       </table>
      </div>
     ):<p className="admin-atm-empty">Nenhum envio registrado. Os e-mails aparecerão aqui quando as primeiras solicitações forem processadas.</p>}
    </section>
    <Link href="/painel/usuarios" className="admin-atm-back">← Voltar à gestão de acessos</Link>
   </div>
  </main>
 );
}
