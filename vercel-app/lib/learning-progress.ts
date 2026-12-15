export const SOLO_SECTIONS = [
  ["individual-1", "Estudo individual · Etapa 1"], ["individual-2", "Estudo individual · Etapa 2"],
  ["individual-3", "Estudo individual · Etapa 3"], ["individual-4", "Estudo individual · Etapa 4"],
  ["individual-retorno", "Estudo individual · Aplicação"],
] as const;

export const LEARNING_TRAILS = [
  {number:"01",title:"Princípios e Discernimento",slug:"principios-e-discernimento",sections:[["investigacao","Investigação"],["percurso","Percurso"],["biblioteca","Artigos e fontes"],["livros","Livros e materiais"],["videos","Vídeos"],["pratica","Aplicação"]]},
  {number:"02",title:"Emoções e Autoconsciência",slug:"emocoes-e-autoconsciencia",sections:[["investigacao","Investigação"],["percurso","Percurso"],["biblioteca","Artigos e fontes"],["livros","Livros"],["videos","Vídeos"],["pratica","Aplicação"]]},
  {number:"03",title:"Autoconhecimento e Hábitos",slug:"autoconhecimento-e-habitos",sections:[["investigacao","Investigação"],["movimentos","Movimentos"],["padroes","Padrões"],["biblioteca","Artigos e fontes"],["livros","Livros"],["videos","Vídeos"],["pratica","Aplicação"]]},
  {number:"04",title:"Confiança e Colaboração",slug:"confianca-e-colaboracao",sections:[["investigacao","Investigação"],["movimentos","Movimentos"],["lentes","Lentes"],["escola","Conteúdo da Escola"],["livros","Livros"],["videos","Vídeos"],["pratica","Aplicação"]]},
  {number:"05",title:"Paradoxos da Liderança",slug:"paradoxos-da-lideranca",sections:[["investigacao","Investigação"],["movimentos","Movimentos"],["tensoes","Tensões"],["escola","Conteúdo da Escola"],["leituras","Leituras"],["videos","Vídeos"],["pratica","Aplicação"]]},
  {number:"06",title:"Resultados e Legado",slug:"resultados-e-legado",sections:[["investigacao","Investigação"],["dimensoes","Dimensões"],["ciclo","Ciclo"],["movimentos","Movimentos"],["escola","Conteúdo da Escola"],["bibliografia","Bibliografia"],["videos","Vídeos"],["pratica","Aplicação"]]},
  {number:"07",title:"Letramento em IA",slug:"letramento-em-ia",sections:[["encontro-1","Encontro 1"],["encontro-2","Encontro 2"],["encontro-3","Encontro 3"],["encontro-4","Encontro 4"],["caderno","Caderno e materiais"],["referencias","Fontes, livros e vídeos"],["avaliacao","Avaliação"],["retorno","Aplicação no trabalho"],...SOLO_SECTIONS]},
  {number:"08",title:"IA, automação e dados aplicados",slug:"ia-automacao-e-dados-aplicados",sections:[["encontro-1","Encontro 1"],["encontro-2","Encontro 2"],["encontro-3","Encontro 3"],["encontro-4","Encontro 4"],["caderno","Caderno e materiais"],["referencias","PDFs e livros"],["videos","Vídeos"],["avaliacao","Avaliação"],["retorno","Aplicação no trabalho"],...SOLO_SECTIONS]},
  {number:"09",title:"Agilidade, flexibilidade e resiliência",slug:"agilidade-flexibilidade-e-resiliencia",sections:[["encontro-1","Encontro 1"],["encontro-2","Encontro 2"],["encontro-3","Encontro 3"],["encontro-4","Encontro 4"],["caderno","Caderno e materiais"],["referencias","PDFs e livros"],["videos","Vídeos"],["avaliacao","Avaliação"],["retorno","Aplicação no trabalho"],...SOLO_SECTIONS]},
  {number:"10",title:"Pensamento analítico e sistêmico",slug:"pensamento-analitico-e-sistemico",sections:[["encontro-1","Encontro 1"],["encontro-2","Encontro 2"],["encontro-3","Encontro 3"],["encontro-4","Encontro 4"],["caderno","Caderno e materiais"],["referencias","PDFs e livros"],["videos","Vídeos"],["avaliacao","Avaliação"],["retorno","Aplicação no trabalho"],...SOLO_SECTIONS]},
  {number:"11",title:"Pensamento criativo",slug:"pensamento-criativo",sections:[["encontro-1","Encontro 1"],["encontro-2","Encontro 2"],["encontro-3","Encontro 3"],["encontro-4","Encontro 4"],["caderno","Caderno e materiais"],["referencias","PDFs e livros"],["videos","Vídeos"],["avaliacao","Avaliação"],["retorno","Aplicação no trabalho"],...SOLO_SECTIONS]},
  {number:"12",title:"Liderança e influência social",slug:"lideranca-e-influencia-social",sections:[["encontro-1","Encontro 1"],["encontro-2","Encontro 2"],["encontro-3","Encontro 3"],["encontro-4","Encontro 4"],["caderno","Caderno e materiais"],["referencias","PDFs e livros"],["videos","Vídeos"],["avaliacao","Avaliação"],["retorno","Aplicação no trabalho"],...SOLO_SECTIONS]},
  {number:"13",title:"Curiosidade e aprendizagem contínua",slug:"curiosidade-e-aprendizagem-continua",sections:[["encontro-1","Encontro 1"],["encontro-2","Encontro 2"],["encontro-3","Encontro 3"],["encontro-4","Encontro 4"],["caderno","Caderno e materiais"],["referencias","PDFs e livros"],["videos","Vídeos"],["avaliacao","Avaliação"],["retorno","Aplicação no trabalho"],...SOLO_SECTIONS]}
] as const;
export const TRAIL_COUNT = String(LEARNING_TRAILS.length).padStart(2, "0");
export type TrailSlug = (typeof LEARNING_TRAILS)[number]["slug"];
export type LearningStatus = "iniciada" | "em_andamento" | "concluida";
export type ProgressRecord = {trail_slug:TrailSlug;status:LearningStatus;section_id:string;updated_at:string};
export function resolveTrail(slug:string){return LEARNING_TRAILS.find(t=>t.slug===slug);}
export function validSection(slug:string, section:string){const t=resolveTrail(slug);return Boolean(t&&t.sections.some(([id])=>id===section));}

export function studyHref(slug: string, section: string) {
  const mode = SOLO_SECTIONS.some(([id]) => id === section) ? "?modo=individual" : "";
  return `/trilhas/${slug}${mode}#${section}`;
}

export function hasIndividualStudy(trail: (typeof LEARNING_TRAILS)[number]) {
  return trail.sections.some(([section]) => section === SOLO_SECTIONS[0][0]);
}

// Editorial journeys have their own numbers, permissions and progress.
// They must never be resolved as existing member tracks.
export const THEMATIC_COLLECTION = "ritmo-v1";
export const THEMATIC_PATH = "/trilhas/tematicas";
export const THEMATIC_VIDEOS = THEMATIC_PATH + "?recurso=videos";
// The public shortcuts go through sign-in. Signed-in members continue immediately.
export const THEMATIC_LOGIN="/entrar?estudo=tematicas";
export const THEMATIC_VIDEO_LOGIN=THEMATIC_LOGIN+"&recurso=videos";
export function thematicEntry(study?:string, resource?:string) {
  if (study!=="tematicas") return null;
  return resource==="videos" ? {path:THEMATIC_VIDEOS,login:THEMATIC_VIDEO_LOGIN}
    : {path:THEMATIC_PATH,login:THEMATIC_LOGIN};
}
export const THEMATIC_SECTIONS = [
  ["presenca", "Presença", "Chegar inteiro", 4],
  ["clareira", "Clareira", "Ampliar a perspectiva", 10],
  ["espectro", "Espectro", "Discernir a virtude", 10],
  ["campo", "Campo", "Sabedoria coletiva", 18],
  ["ciclo", "Ciclo", "Integrar à prática", 12],
  ["horizonte", "Horizonte", "Bem comum e futuro", 6],
] as const;
export const validTheme = (id: string) => /^(0[1-9]|1[0-9])$/.test(id);
export const validPhase = (id: string) => THEMATIC_SECTIONS.some(([key]) => key === id);
export type PhaseRecord = {phase:string; completed:boolean; note:string; revision:number; individual:boolean; answers:Record<string,string>};
export function resumePhase(done: readonly string[]) {
  return THEMATIC_SECTIONS.find(([id]) => !done.includes(id))?.[0] ?? "horizonte";
}

type SavedPhase=Pick<PhaseRecord,"phase"|"completed"|"individual">;
// Records are newest first. Preserve incomplete drafts even when no phase is complete.
export function resumeTheme(records:readonly SavedPhase[]) {
  const last=records[0];
  const done=records.filter(r=>r.completed).map(r=>r.phase);
  const target=last && !last.completed ? last.phase : done.length && done.length<6 ? resumePhase(done) : "";
  return {done,target,individual:last?.individual??false};
}
