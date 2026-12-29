import "server-only";
import { auth, authConfigured } from "../auth";
import { can } from "./permissions";
import { roleForEmailAsync } from "./access";
import { permittedEmail, permittedTrail } from "./individual-access";
import { databaseConfigured, dbQuery } from "./database";
import { LEARNING_TRAILS, THEMATIC_COLLECTION } from "./learning-progress";
import { readCollection, canOpenEdition } from "./thematic-model";
import { thematicLink } from "./thematic-links";
import materials from "../data/capas-materiais.json";
import manifest from "../data/origens-visuais.json";

const assets = Object.values(materials).flat();
const descriptions:Record<string,string>={
  roda:"Participantes reunidos em círculo organizam cartões em uma atividade da Escola.",
  leitura:"Participante registra ideias em um caderno.",
  encontro:"Facilitadora conduz um encontro diante de um grupo.",
  emocoes:"Notas sobre emoções e decisões junto de um computador.",
  equilibrio:"Pedras de diferentes tamanhos em equilíbrio.",
  escolhas:"Silhueta formada por peças de quebra-cabeça coloridas.",
  legado:"Pessoa observa a cidade a partir de uma sala de reuniões.",
  coerencia:"Mesa de trabalho diante de uma janela ao pôr do sol.",
  presenca:"Borboleta sobre uma mão estendida em um campo.",
  onda:"Ondas em tons azuis sobre fundo escuro.",
  autoconhecimento:"Pessoa com a cabeça envolta por uma nuvem."
};
const covers = new Map(manifest.imagens.flatMap(x => x.capaCatalogo
  ? [[x.capaCatalogo.arquivo, x.observacao] as const] : []));

// A release applies only to the specific collection reviewed for member access.
// Unmarked documents and subsequent edits are private by default. The editorial
// status and the release are independent. Neither changes the caller's role.
async function loadCollection() {
  const [row]=await dbQuery<{document:unknown;published:boolean}>(`
    SELECT document, COALESCE(
      document #>> '{publication,audience}' = 'members' AND
      document #>> '{publication,revision}' = md5((document - 'publication')::text),
      false) AS published
    FROM biblioteca_thematic_collections WHERE code=$1`,[THEMATIC_COLLECTION]);
  const doc=readCollection(row?.document);
  return doc ? {doc,published:row.published===true} : null;
}

// Reuse the dashboard's existing trail decisions. Never pass the document to the client.
export async function thematicSummary(allowedSlugs:readonly string[],reviewer:boolean) {
  if (!databaseConfigured || !allowedSlugs.length) return null;
  try {
    const edition=await loadCollection();
    if (!edition || !canOpenEdition(edition.published,reviewer)) return null;
    const allowed=new Set<string>(LEARNING_TRAILS.filter(t=>allowedSlugs.includes(t.slug)).map(t=>t.number));
    const count=edition.doc.items.filter(t=>allowed.has(t.parent)).length;
    return count ? {count,published:edition.published} : null;
  } catch { return null; }
}

// Catalogue, direct URLs and writes all enforce the same access decisions.
export async function thematicAccess(number?:string) {
  if (!authConfigured || !databaseConfigured) return null;
  const email=(await auth())?.user?.email?.trim().toLowerCase();
  if (!email) return null;
  const role=await roleForEmailAsync(email);
  if (!role || !can(role,"tracks:read")) return null;
  const reviewer=can(role,"drafts:read") && await permittedEmail(email,"drafts:read");
  const edition=await loadCollection();
  if (!edition || !canOpenEdition(edition.published,reviewer)) return null;
  const {doc,published}=edition;
  const selected=doc.items.filter(t=>number===undefined || t.number===number);
  const links=LEARNING_TRAILS.filter(t=>selected.some(s=>s.parent===t.number));
  const flags=await Promise.all(links.map(t=>permittedTrail(email,t.slug)));
  const allowed=links.filter((_,index)=>flags[index]);
  const items=selected.flatMap(theme=>{
    const parent=allowed.find(t=>t.number===theme.parent);
    const src="/capas-trilhas/"+theme.cover+".webp";
    const alt=covers.has(src) && descriptions[theme.cover];
    const video=assets.find(a=>a.kind==="video" && a.source===theme.video);
    const reading=thematicLink(theme.book);
    const book=assets.find(a=>a.kind==="pdf" && a.source===reading);
    if (!parent || !alt || !video || !book) return [];
    const sources=theme.sources.map(key=>{
      const source=doc.sources[key];
      return {...source,url:thematicLink(source.url)};
    });
    return [{theme,parent,src,alt,video,book,sources}];
  });
  if (!items.length) return null;
  return {email,role,reviewer,published,items,questions:doc.questions,sample:doc.pilot,version:doc.version,reviewDate:doc.reviewDate,status:doc.status,atlasUrl:doc.atlasUrl};
}
