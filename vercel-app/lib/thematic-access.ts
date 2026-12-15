import "server-only";
import { auth, authConfigured } from "../auth";
import { can } from "./permissions";
import { roleForEmailAsync } from "./access";
import { permittedEmail, permittedTrail } from "./individual-access";
import { databaseConfigured, dbQuery } from "./database";
import { LEARNING_TRAILS, THEMATIC_COLLECTION } from "./learning-progress";
import { readCollection } from "./thematic-model";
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

// Intentionally omit the entire callout if this release has not been provisioned yet.
export async function hasThematicCollection() {
  if (!databaseConfigured) return false;
  try {
    const rows=await dbQuery("SELECT 1 FROM biblioteca_thematic_collections WHERE code=$1",[THEMATIC_COLLECTION]);
    return rows.length>0;
  } catch { return false; }
}

// Enforce the same role, draft and linked track checks for index, detail and writes.
// Never pass the raw collection to a client component.
export async function thematicAccess(number?:string) {
  if (!authConfigured || !databaseConfigured) return null;
  const email=(await auth())?.user?.email?.trim().toLowerCase();
  if (!email) return null;
  const role=await roleForEmailAsync(email);
  if (!can(role,"drafts:read") || !await permittedEmail(email,"drafts:read")) return null;
  const [row]=await dbQuery<{document:unknown}>(
    "SELECT document FROM biblioteca_thematic_collections WHERE code=$1",[THEMATIC_COLLECTION]);
  const doc=readCollection(row?.document);
  if (!doc) return null;
  const selected=doc.items.filter(t=>number===undefined || t.number===number);
  const links=LEARNING_TRAILS.filter(t=>selected.some(s=>s.parent===t.number));
  const flags=await Promise.all(links.map(t=>permittedTrail(email,t.slug)));
  const allowed=links.filter((_,index)=>flags[index]);
  const items=selected.flatMap(theme=>{
    const parent=allowed.find(t=>t.number===theme.parent);
    const src="/capas-trilhas/"+theme.cover+".webp";
    const alt=covers.has(src) && descriptions[theme.cover];
    const video=assets.find(a=>a.kind==="video" && a.source===theme.video);
    const book=assets.find(a=>a.kind==="pdf" && a.source===theme.book);
    if (!parent || !alt || !video || !book) return [];
    return [{theme,parent,src,alt,video,book,sources:theme.sources.map(key=>doc.sources[key])}];
  });
  if (!items.length) return null;
  return {email,role,items,questions:doc.questions,sample:doc.pilot,version:doc.version,reviewDate:doc.reviewDate,status:doc.status,atlasUrl:doc.atlasUrl};
}
