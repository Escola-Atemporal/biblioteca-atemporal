import { thematicSummary } from "../../lib/thematic-access";
import { can } from "../../lib/permissions";
import BrandLogo from "../components/BrandLogo";
import PresenceHeartbeat from "../components/PresenceHeartbeat";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, authConfigured, signOut } from "../../auth";
import { roleForEmailAsync } from "../../lib/access";
import { databaseConfigured,dbQuery } from "../../lib/database";
import type { ProgressRecord } from "../../lib/learning-progress";
import ProgressCards from "./ProgressCards";
import {LEARNING_TRAILS, THEMATIC_PATH, THEMATIC_VIDEOS} from "../../lib/learning-progress";
import {permittedTrail,permittedEmail} from "../../lib/individual-access";
import LearningOverview, { type RecentReflection } from "./LearningOverview";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Meu painel | Biblioteca Atemporal",
  description: "Espaço reservado de aprendizagem da Escola Atemporal.",
  robots: { index: false, follow: false },
};

export default async function Painel({searchParams}:{searchParams:Promise<{progresso?:string;acesso?:string}>}) {
  if (!authConfigured) redirect("/entrar");
  const session = await auth();
  if (!session?.user?.email) redirect("/entrar");
  const currentEmail=session.user.email;
  const role = await roleForEmailAsync(currentEmail);
  if (!role) redirect("/entrar");

  const params=await searchParams;
  const canReviewDrafts = await permittedEmail(session.user.email, "drafts:read");
  const allowedFlags=await Promise.all(LEARNING_TRAILS.map(t=>permittedTrail(currentEmail,t.slug)));
  const allowedTrails=LEARNING_TRAILS.filter((_,i)=>allowedFlags[i]).map(t=>t.slug);
  const thematic=await thematicSummary(allowedTrails,canReviewDrafts && can(role,"drafts:read"));
  let progress:ProgressRecord[]=[];
  let progressUnavailable=!databaseConfigured;
  if(databaseConfigured)try{
    progress=await dbQuery<ProgressRecord>("SELECT trail_slug,status,section_id,updated_at::text AS updated_at FROM biblioteca_learning_progress WHERE email=$1",[session.user.email.trim().toLowerCase()]);
  }catch{progressUnavailable=true;}

  let reflections:RecentReflection[]=[];
  let reflectionCount:number|null=null;
  let reflectionsUnavailable=!databaseConfigured;
  if(databaseConfigured)try{
    const [latest, counts]=await Promise.all([
      dbQuery<RecentReflection>("SELECT id::text AS id,title,trail_slug,updated_at::text AS updated_at FROM biblioteca_reflection_notes WHERE email=$1 ORDER BY updated_at DESC LIMIT 3",[session.user.email.trim().toLowerCase()]),
      dbQuery<{total:number}>("SELECT count(*)::int AS total FROM biblioteca_reflection_notes WHERE email=$1",[session.user.email.trim().toLowerCase()])
    ]);
    reflections=latest;
    reflectionCount=counts[0]?.total??0;
    reflectionsUnavailable=false;
  }catch{reflectionsUnavailable=true;}

  return (
    <main className="dashboard-atm">
      <PresenceHeartbeat section="Meu painel" />
      <header className="topbar login-atm-topbar">
        <BrandLogo />
        <nav aria-label="Navegação do painel">
          <Link href="/">Biblioteca</Link>
          <Link href="/arquivos">Arquivos</Link>
          <form action={async () => { "use server"; await signOut({ redirectTo: "/entrar" }); }}>
            <button type="submit" className="dashboard-atm-logout">Sair da conta ↗</button>
          </form>
        </nav>
      </header>

      <section className="dashboard-atm-hero">
        <div className="dashboard-atm-container">
          <span className="dashboard-atm-eyebrow">ESPAÇO DE APRENDIZAGEM / ACESSO AUTORIZADO</span>
          <h1>Seu repertório <em>continua aqui.</em></h1>
          <p>Um convite para conhecer, refletir e transformar conhecimento em experiências que permanecem.</p>
          <div className="dashboard-hero-actions">
            {thematic && <Link className="dashboard-study-link" href={THEMATIC_PATH} prefetch={false}>
              {thematic.published ? "Trilhas temáticas" : "Revisar trilhas temáticas"} <span aria-hidden="true">↗</span>
            </Link>}
            {thematic && <Link className="dashboard-study-link" href={THEMATIC_VIDEOS} prefetch={false}>Vídeos das trilhas <span aria-hidden="true">↗</span></Link>}
            <a className={thematic?"hero-account-link":"dashboard-study-link"} href="#personal-learning-heading">Ir para meus estudos <span aria-hidden="true">↓</span></a>
          </div>
          <div className="dashboard-atm-user">
            <span><strong>CONTA</strong> {session.user.email}</span>
            <span><strong>PERFIL</strong> {role}</span>
            <span><strong>SESSÃO</strong> autenticada</span>
          </div>
        </div>
      </section>

      <div className="dashboard-atm-body dashboard-atm-container">
        {params.progresso==="salvo"&&<p role="status" className="learning-save-confirmation">Progresso atualizado com sucesso. Você poderá retomar esta trilha de onde parou.</p>}
        {params.acesso==="restrito"&&<p role="alert" className="learning-save-confirmation">Esta trilha não está liberada para sua conta. Consulte a administração da Escola.</p>}
        {thematic && <section className="dashboard-atm-editorial" aria-labelledby="temas-heading">
          <div><span className="dashboard-atm-eyebrow">{thematic.published
            ? "RITMO EA · "+thematic.count+(thematic.count===1?" TRILHA":" TRILHAS")
            : "CURADORIA · EM VALIDAÇÃO"}</span>
            <h2 id="temas-heading">Trilhas <em>temáticas.</em></h2>
            <p>{thematic.published
              ? "Escolha um tema para estudar no seu ritmo ou preparar um encontro de uma hora. Salve suas reflexões e retome de onde parou."
              : "Prepare uma experiência em seis fases, teste as atividades e registre o que precisa de revisão."}</p>
          </div>
          <Link className="dashboard-atm-editorial-link" href={THEMATIC_PATH}>Abrir trilhas temáticas ↗</Link>
        </section>}
        <LearningOverview progress={progress} progressUnavailable={progressUnavailable} reflections={reflections} reflectionsUnavailable={reflectionsUnavailable} reflectionCount={reflectionCount} allowedTrails={allowedTrails}/>
        <div className="dashboard-atm-heading" id="minhas-trilhas">
          <div>
            <span className="dashboard-atm-eyebrow dark">SUAS JORNADAS</span>
            <h2>Treze trilhas para <em>seguir investigando.</em></h2>
          </div>
          <p>Escolha um tema. Cada percurso reúne textos, referências e perguntas para experimentar na vida real.</p>
        </div>
        <ProgressCards progress={progress} unavailable={progressUnavailable} allowedTrails={allowedTrails}/>
        {role === "administrador" && <section className="dashboard-atm-editorial" aria-labelledby="dashboard-institutional"><div><span className="dashboard-atm-eyebrow">FORMAÇÃO INSTITUCIONAL</span><h2 id="dashboard-institutional">Knowledge <em>Transfer.</em></h2><p>Da essência à prática. Formação reservada para continuidade do conhecimento institucional.</p></div><Link href="/trilhas/knowledge-transfer" className="dashboard-atm-editorial-link">Acessar formação ↗</Link></section>}
        <section className="dashboard-atm-editorial" aria-labelledby="dashboard-caderno">
          <div><span className="dashboard-atm-eyebrow">SEU ESPAÇO DE REFLEXÃO</span>
            <h2 id="dashboard-caderno">Um caderno para <em>revisitar suas ideias.</em></h2>
            <p>Registre reflexões pessoais inspiradas nas trilhas. Suas anotações ficam vinculadas à sua conta e podem ser editadas ou excluídas por você.</p>
          </div>
          <Link href="/painel/caderno" className="dashboard-atm-editorial-link">Abrir meu caderno ↗</Link>
        </section>
        <section className="dashboard-atm-editorial" aria-labelledby="dashboard-acervo">
          <div>
            <span className="dashboard-atm-eyebrow">COLEÇÃO BIBLIOTECA ATEMPORAL</span>
            <h2 id="dashboard-acervo">Arquivos da <em>Biblioteca.</em></h2>
            {canReviewDrafts
              ? <p>Encontre os nove e-books autorais, guias e documentos de apoio em um só lugar. Busque por tema, navegue pelas pastas e abra ou baixe os arquivos no Drive da Escola.</p>
              : <p>A coleção de e-books está em revisão editorial. O acesso às minutas é reservado à administração e à curadoria até a aprovação de distribuição.</p>}
          </div>
          {canReviewDrafts
            ? <Link href="/arquivos" className="dashboard-atm-editorial-link">Explorar os arquivos ↗</Link>
            : <Link href="/#trilhas" className="dashboard-atm-editorial-link">Explorar acervo público ↗</Link>}
        </section>
        {can(role, "users:manage") && (
          <section className="admin-atm-dashboard-callout">
            <div>
              <span className="dashboard-atm-eyebrow">GESTÃO ADMINISTRATIVA</span>
              <h2>Convites e permissões.</h2>
              <p>Cadastre pessoas, acompanhe ativações e gerencie quem pode acessar a Biblioteca e o acervo editorial.</p>
            </div>
            <Link href="/painel/usuarios">Administrar acessos ↗</Link>
          </section>
        )}
        <div className="dashboard-atm-bottom">
          <p><strong>O resultado importa. O como também.</strong> A Escola Atemporal valoriza escolhas conscientes, relações genuínas e aprendizado contínuo.</p>
          <form action={async () => { "use server"; await signOut({ redirectTo: "/entrar" }); }}>
            <button type="submit" className="dashboard-atm-exit">Encerrar sessão</button>
          </form>
        </div>
      </div>
    </main>
  );
}
