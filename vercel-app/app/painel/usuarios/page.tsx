import { can } from "../../../lib/permissions";
import LibraryHeader from "../../components/LibraryHeader";
import PresenceHeartbeat from "../../components/PresenceHeartbeat";
import PresenceMonitor from "./PresenceMonitor";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, authConfigured, signOut } from "../../../auth";
import { roleForEmailAsync } from "../../../lib/access";
import { dbQuery, databaseConfigured } from "../../../lib/database";
import { emailConfigured } from "../../../lib/email";
import InviteControls from "./InviteControls";
import MemberPasswordReset from "./MemberPasswordReset";
import { setAccountActive, changeAccountRole } from "./actions";
import { LEARNING_TRAILS } from "../../../lib/learning-progress";
import PermissionControl from "./PermissionControl";
import type { AccessResource } from "../../../lib/individual-access";
import RequestReviewRow, { type MembershipRequest } from "./RequestReviewRow";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Gerenciar acessos | Escola Atemporal",
  description: "Administração de convites e perfis da Biblioteca Atemporal.",
  robots: { index: false, follow: false },
};

type MemberRow = {
  email: string;
  display_name: string;
  role: string;
  active: boolean;
  has_password: boolean;
  created_at: string;
};
type SummaryRow = { pending: string };
type OverrideRow={email:string;resource:string;allowed:boolean};

export default async function UsersPanel() {
  if (!authConfigured) redirect("/entrar");
  const session = await auth();
  const email = session?.user?.email;
  if (!email) redirect("/entrar");
  if (!can(await roleForEmailAsync(email), "users:manage")) redirect("/painel");
  if (!databaseConfigured) {
    return <main className="admin-atm-page"><LibraryHeader account /><section className="admin-atm-container"><h1>Gestão de usuários</h1><p>O banco de usuários ainda precisa ser conectado ao serviço de hospedagem.</p><Link href="/painel">← Voltar ao painel</Link></section></main>;
  }
  let users: MemberRow[] = [];
  let pending = 0;
  let requests: MembershipRequest[] = [];
  let overrides:OverrideRow[]=[];
  let databaseUnavailable = false;
  try {
    [users, pending, requests, overrides] = await Promise.all([
      dbQuery<MemberRow>(
        `SELECT email,display_name,role,active,(password_hash IS NOT NULL) AS has_password,created_at
         FROM biblioteca_access_accounts ORDER BY created_at DESC LIMIT 300`,
      ),
      dbQuery<SummaryRow>(
        "SELECT count(*)::text AS pending FROM biblioteca_access_invites WHERE used_at IS NULL AND expires_at>now()",
      ).then((r) => Number(r[0]?.pending ?? 0)),
      dbQuery<MembershipRequest>(
        `SELECT id,full_name,email,context,created_at::text AS created_at
         FROM biblioteca_membership_requests
         WHERE status='pending' ORDER BY created_at ASC LIMIT 100`,
      ),
      dbQuery<OverrideRow>("SELECT email,resource,allowed FROM biblioteca_access_overrides"),
    ]);
  } catch { databaseUnavailable = true; }

  return (
    <main className="admin-atm-page">
      <PresenceHeartbeat section="Gestão de usuários" />
      <LibraryHeader account>
        <nav aria-label="Navegação administrativa">
          <Link href="/painel">Meu painel</Link>
          <form action={async () => { "use server"; await signOut({redirectTo:"/entrar"}); }}>
            <button className="dashboard-atm-logout" type="submit">Sair ↗</button>
          </form>
        </nav>
      </LibraryHeader>
      <section className="admin-atm-hero">
        <div className="admin-atm-container">
          <span className="admin-atm-eyebrow">ESCOLA ATEMPORAL · ADMINISTRAÇÃO</span>
          <h1>Gestão de <em>acessos.</em></h1>
          <p>Convide pessoas, acompanhe a ativação das contas e defina quem pode acessar cada área da Biblioteca.</p>
          <div className="admin-atm-facts">
            <span><strong>{users.length}</strong> usuários cadastrados no banco</span>
            <span><strong>{requests.length}</strong> pedidos aguardando avaliação</span>
            <span><strong>{pending}</strong> convites pendentes</span>
            <span><strong>03</strong> perfis + permissões por e-mail</span>
          </div>
        </div>
      </section>
      <div className="admin-atm-container admin-atm-main">
        {databaseUnavailable ? (
          <div role="alert" className="admin-atm-feedback admin-atm-failure">
            O banco de dados não respondeu. Nenhuma alteração foi realizada. Tente novamente mais tarde.
          </div>
        ) : (
          <>
            <div className="email-atm-notice">
              <div>
                <strong>{emailConfigured ? "Comunicação por e-mail configurada" : "Envio automático aguardando configuração"}</strong>
                <p>{emailConfigured
                  ? "Convites, decisões e confirmações serão enviados pelo provedor de e-mail."
                  : "O envio automático está pausado. Para recuperação, confirme a identidade do titular e gere um link individual na conta. Compartilhe apenas com o endereço cadastrado."}
                  {!emailConfigured && process.env.BIBLIOTECA_ADMIN_INVITES_ENABLED==="true" && " Convites manuais disponíveis para experiencialistas."}</p>
              </div>
              <Link href="/painel/emails">Acompanhar e-mails ↗</Link>
            </div>
            <section className="request-atm-review-section" id="solicitacoes" aria-labelledby="request-atm-review-title">
              <div className="admin-atm-section-head">
                <div>
                  <span className="admin-atm-eyebrow">SOLICITAÇÕES DE PARTICIPAÇÃO</span>
                  <h2 id="request-atm-review-title">Avaliar novos membros.</h2>
                </div>
                <div className="request-atm-review-intro">
                  <p>Pedidos recebidos pelo formulário público. Aprovar gera um convite pessoal de ativação; não libera a conta imediatamente.</p>
                  <Link href="/painel/usuarios#solicitacoes">Atualizar solicitações ↗</Link>
                </div>
              </div>
              {requests.length ? (
                <div className="request-atm-review-list">
                  {requests.map((request) => <RequestReviewRow key={request.id} request={request} emailReady={emailConfigured}/>)}
                </div>
              ) : (
                <div className="admin-atm-empty">Não há solicitações aguardando análise. O formulário público pode ser acessado em <Link href="/solicitar-acesso">Solicitar participação ↗</Link>.</div>
              )}
              <p className="admin-atm-privacy">Somente administradores podem aprovar ou recusar solicitações. Os convites devem ser compartilhados individualmente e não concedem acesso aos PDFs em revisão.</p>
            </section>

            <section className="admin-atm-people" aria-labelledby="intelligence-panel-link">
              <div className="admin-atm-section-head"><div>
                <span className="admin-atm-eyebrow">INTELIGÊNCIA DA BIBLIOTECA</span>
                <h2 id="intelligence-panel-link">Indicadores de participação.</h2>
              </div><p>Consulte contas ativas, convites, presença e eventos de acesso em um painel administrativo separado.</p></div>
              <Link href="/painel/inteligencia" className="admin-atm-primary" style={{display:"inline-block",textDecoration:"none"}}>Abrir indicadores ↗</Link>
            </section>
            <PresenceMonitor />
            <InviteControls emailReady={emailConfigured}
              manualReady={!emailConfigured && process.env.BIBLIOTECA_ADMIN_INVITES_ENABLED === "true"}/>
            <section className="admin-atm-people" aria-labelledby="admin-atm-people-title">
              <div className="admin-atm-section-head">
                <div>
                  <span className="admin-atm-eyebrow">CONTROLE DE PERMISSÕES</span>
                  <h2 id="admin-atm-people-title">Pessoas cadastradas.</h2>
                </div>
                <p>Defina um perfil geral e personalize a liberação ou o bloqueio de trilhas e do acervo para cada e-mail. As mudanças são aplicadas na próxima requisição.</p>
              </div>
              {!users.length ? (
                <p className="admin-atm-empty">Ainda não há contas persistentes. Sua conta administradora inicial permanece autorizada pelo Render. Use o formulário acima para convidar a primeira pessoa.</p>
              ) : (
                <div className="admin-atm-table-wrap">
                  <table className="admin-atm-table">
                    <thead><tr><th scope="col">Pessoa</th><th scope="col">Perfil</th><th scope="col">Situação</th><th scope="col">Ação</th><th scope="col">Acessos individuais</th></tr></thead>
                    <tbody>
                      {users.map((u) => (
                        <tr key={u.email}>
                          <td><strong>{u.display_name}</strong><span>{u.email}</span></td>
                          <td>
                            {u.email === email?.trim().toLowerCase() ? <strong>{u.role}</strong> : (
                              <form action={changeAccountRole} className="admin-atm-inline">
                                <input name="email" type="hidden" value={u.email}/>
                                <select name="role" defaultValue={u.role} aria-label={`Alterar perfil de ${u.display_name}`}>
                                  <option value="experiencialista">Experiencialista</option>
                                  <option value="curador">Curador</option>
                                  <option value="administrador">Administrador</option>
                                </select>
                                <button type="submit">Salvar</button>
                              </form>
                            )}
                          </td>
                          <td>
                            <span className={`admin-atm-state ${u.active && u.has_password ? "is-active" : ""}`}>
                              {u.active && u.has_password ? "Ativo" : !u.has_password ? "Aguardando senha" : "Desativado"}
                            </span>
                          </td>
                          <td>
                            {u.email === email?.trim().toLowerCase() ? <span>Esta conta</span> : !u.has_password ? (
                              <span>Aguardando ativação pelo convite</span>
                            ) : (
                              <form action={setAccountActive} className="admin-atm-inline">
                                <input name="email" type="hidden" value={u.email}/>
                                <input name="action" type="hidden" value={u.active ? "deactivate" : "activate"}/>
                                <button type="submit">{u.active ? "Desativar" : "Reativar"}</button>
                              </form>
                            )}
                            {u.active && u.has_password && u.email !== email?.trim().toLowerCase() && (
                              <MemberPasswordReset email={u.email} />
                            )}
                          </td>
                          <td className="access-override-cell">
                            {u.role==="administrador" ? <span>Perfil administrativo — acesso integral</span> :
                            <details className="access-override-details">
                              <summary>Personalizar permissões</summary>
                              <div className="access-override-list">
                                <p>Escolha por área: <strong>Padrão do perfil</strong>, <strong>Liberar</strong> ou <strong>Bloquear</strong>.</p>
                                {([
                                  {resource:"drafts:read" as AccessResource,label:"Acervo editorial (PDFs em revisão)"},
                                  ...LEARNING_TRAILS.map(t=>({resource:`trail:${t.slug}` as AccessResource,label:`Trilha ${t.number} — ${t.title}`}))
                                ]).map(item=>{
                                  const override=overrides.find(o=>o.email===u.email&&o.resource===item.resource);
                                  return <PermissionControl key={item.resource} email={u.email} resource={item.resource}
                                   label={item.label} mode={override?(override.allowed?"allow":"deny"):"inherit"}/>;
                                })}
                              </div>
                            </details>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="admin-atm-privacy">Somente administradores podem alterar contas. O acesso individual é verificado no servidor, inclusive ao abrir links diretos das trilhas. O acesso aos arquivos do Google Drive continua sujeito às permissões dos documentos. A ativação de login não equivale à aprovação dos e-books para distribuição.</p>
            </section>
          </>
        )}
        <Link href="/painel" className="admin-atm-back">← Retornar ao meu painel</Link>
      </div>
    </main>
  );
}
