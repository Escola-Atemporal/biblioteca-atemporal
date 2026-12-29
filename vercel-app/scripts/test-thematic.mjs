import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { THEMATIC_SECTIONS as phases, validTheme, validPhase, resumePhase, resolveTrail, thematicEntry, THEMATIC_PATH, THEMATIC_VIDEOS } from "../lib/learning-progress.ts";
import { matches,readCollection,canOpenEdition } from "../lib/thematic-model.ts";
import { thematicLink } from "../lib/thematic-links.ts";
import { livrosTrilha01 } from "../data/referencias-trilha-01.ts";
import { livrosTrilha03 } from "../data/referencias-trilha-03.ts";
import { livrosTrilha04 } from "../data/referencias-trilha-04.ts";
import { obrasTrilha05 } from "../data/referencias-trilha-05.ts";

assert.equal(phases.reduce((n,step)=>n+step[3],0),60);
assert.equal(new Set(phases.map(([id])=>id)).size,6);
const completed=[];
for (const [phase] of phases) {
  assert.ok(validPhase(phase));
  assert.equal(resumePhase(completed),phase);
  completed.push(phase);
}
for(const invalid of ["","00","1","20","01/","01#campo","../01","01\n"]) assert.ok(!validTheme(invalid));
for(const invalid of ["topo","percurso","videos","livros","constructor",""]) assert.ok(!validPhase(invalid));
assert.ok(matches("EDUCACAO pratica","Prática de educação"));
assert.ok(!matches("educacao risco","Educação"));
const theme=Object.fromEntries(("title audience opening probe project habit impact caseTitle recall sentence situation low virtue high dilemma second metaphor firstName firstTask secondName secondTask measure risk tool debrief").split(" ").map(k=>[k,"Exemplo"]));
const source={title:"Exemplo",author:"Autor",guide:"Leitura",kind:"Modelo",url:"https://example.org/1"};
const fixture={questions:Array(6).fill("Teste"),pilot:{question:"A",example:"B",guide:"C"},version:"1",reviewDate:"2026-12-15",status:"Teste",atlasUrl:"https://example.org/",sources:{a:source,b:{...source,url:"https://example.org/2"}},
 items:Array.from({length:19},(_,i)=>({...theme,number:String(i+1).padStart(2,"0"),wave:i<5?1:i<12?2:3,
   cover:"foto",parent:"01",tags:["tag"],atlas:["a"],sources:["a","b"],lessons:["1-2"],
   book:"https://example.org/read",video:"https://example.org/watch"}))};
assert.ok(readCollection(fixture));
for(const item of fixture.items){assert.ok(validTheme(item.number));assert.equal(resolveTrail(item.number),undefined);}
for(const invalid of [{wave:3},{cover:"../x"},{parent:"00"},{firstTask:""},{sources:["a","a"]},
  {video:"javascript:alert(1)"},{lessons:["1-6"]},{number:"02"}])
  assert.equal(readCollection({...fixture,items:[{...fixture.items[0],...invalid},...fixture.items.slice(1)]}),null);
assert.equal(readCollection({...fixture,atlasUrl:"data:text/html,hello"}),null);
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const access=read("lib/thematic-access.ts");
// A changed reading URL must still resolve to a cover or the whole theme disappears.
const books=Object.values(JSON.parse(read("data/capas-materiais.json"))).flat().filter(x=>x.kind==="pdf");
const enap=thematicLink("https://repositorio.enap.gov.br/jspui/bitstream/1/7659/1/Apostila%20Autoconhecimento%20e%20Motiva%C3%A7%C3%A3o.pdf");
const unesco=thematicLink("https://unesdoc.unesco.org/ark:/48223/pf0000381137_por");
assert.equal(enap,"https://repositorio.enap.gov.br/handle/1/7659");
assert.ok(unesco.endsWith("/sthem-ia-17-unesco-recomendacoes-sobre-a-etica-da-ia-2021.pdf"));
const groups=thematicLink("https://pressbooks.pub/smallgroup/");
const leadership=thematicLink("https://link.springer.com/book/10.1007/978-3-031-03799-3");
const integrity=thematicLink("https://www.oecd.org/pt/publications/manual-de-integridade-publica-da-ocde_db62f5a7-pt.html");
for(const url of [enap,unesco,groups,leadership,integrity]){
  assert.ok(books.some(book=>book.source===url && book.image));
  assert.equal(thematicLink(url),url);
}
assert.equal(groups,"https://oerrepository.ntt.edu.vn/bitstreams/bbef271a-ccf4-4ead-92fd-3aff7c189b0c/download");
assert.equal(leadership,"https://files.znu.edu.ua/files/Bibliobooks/Inshi68/0049708.pdf");
assert.equal(integrity,"https://www.oecd.org/content/dam/oecd/pt/publications/reports/2020/05/oecd-public-integrity-handbook_598692a5/db62f5a7-pt.pdf");
assert.equal(livrosTrilha04.find(x=>x.id==="small-group").urlArquivo,groups);
assert.equal(obrasTrilha05.find(x=>x.id==="lideranca-estrategica").href,leadership);
assert.ok(livrosTrilha01.some(x=>x.urlFonte===integrity && x.urlDownload===integrity));
const pdf=books.find(book=>book.source===enap).download;
assert.equal(pdf,"https://repositorio.enap.gov.br/bitstreams/635b766d-52f8-49bb-bd32-149bf9b802d4/download");
assert.ok(livrosTrilha03.some(x=>x.urlFonte===enap && x.urlArquivo===pdf));
assert.ok(livrosTrilha01.some(x=>x.urlDownload===unesco));
for(const [original,host,part] of [
  ["https://www.mckinsey.com/capabilities/people-and-organization/our-insights/psychological-safety-and-the-critical-role-of-leadership-development","cmcp.org","McKinsey-Psychological-safety-and-the-critical-role-of-leadership-development-2021.pdf"],
  ["https://doi.org/10.1146/annurev-orgpsych-032516-113108","selfdeterminationtheory.org","2017_DeciOlafsenRyan_annurev-orgpsych.pdf"],
  ["https://pubmed.ncbi.nlm.nih.gov/12916575/","onlineacademiccommunity.uvic.ca","gross-john-2003.pdf"],
  ["https://pubmed.ncbi.nlm.nih.gov/30008542/","pmc-oa-opendata.s3.amazonaws.com","PMC6027782.1.pdf"],
  ["https://pubmed.ncbi.nlm.nih.gov/19840381/","pmc-oa-opendata.s3.amazonaws.com","PMC2770024.1.pdf"],
  ["https://pmc.ncbi.nlm.nih.gov/articles/PMC7799745/","journals.plos.org","article?id=10.1371%2Fjournal.pone.0245066"],
  ["https://doi.org/10.1787/ec0624a6-en","www.oecd.org","ec0624a6-en.pdf"],
  ["https://pubmed.ncbi.nlm.nih.gov/37158211/","www.sjweh.fi","4097"],
  ["https://www.oecd.org/en/topics/sub-issues/ai-principles.html","oecd.ai","ai-principles"],
  ["https://thecynefin.co/wp-content/uploads/2026/02/Sense-making-in-a-complex-and-complicated-world.pdf#page=7","vdc.edu.au","Sense-making-in-a-complex-and-complicated-world.pdf#page=7"],
  ["https://dash.harvard.edu/entities/publication/13a7b031-0fdd-45ec-a7e0-2b80e2bc679f","web.mit.edu","Edmondson_1999"],
  ["https://doi.org/10.1037/0033-2909.119.2.254","mrbartonmaths.com","feedback%20interventions.pdf"],
  ["https://pmc.ncbi.nlm.nih.gov/articles/PMC5234826/","journals.plos.org","journal.pone.0169604"],
  ["https://www.nature.com/articles/s44159-022-00081-9","pmc-oa-opendata.s3.amazonaws.com","PMC9244574.1.pdf"],
  ["https://pmc.ncbi.nlm.nih.gov/articles/PMC8397507/","www.frontiersin.org","10.3389/fpsyg.2021.629354"]
]){
  const target=thematicLink(original);
  assert.equal(new URL(target).origin,"https://"+host);
  assert.ok(target.includes(part));
  assert.equal(thematicLink(target),target);
  assert.equal(thematicLink(original+"?other=1"),original+"?other=1");
}
assert.ok(access.includes("thematicLink(theme.book)") && access.includes("thematicLink(source.url)"));
console.log("OK: cinco leituras com capa e quinze fontes de pesquisa em endereços verificados.");
for(const check of ['can(role,"drafts:read")','permittedEmail(email,"drafts:read")','permittedTrail(email,t.slug)'])assert.ok(access.includes(check));
const action=read("app/trilhas/tematicas/actions.ts");
assert.match(action,/await thematicAccess\(number\)[\s\S]+access.email[\s\S]+AND email=\$2[\s\S]+AND revision=\$7/);
assert.match(read("app/trilhas/tematicas/[numero]/page.tsx"),/thematicAccess\(numero\)[\s\S]+access.email[\s\S]+role!=="administrador"/);
console.log("OK: coleção temática, registros de fase, regras de acesso e retomada.");

const editorial={exercise:"A",watch:"B",policy:"C",bookNote:"D",
  guide:Array(6).fill({script:"P",evidence:"Q"}),
  cue:{marker:"03:25",origin:"Índice",url:"https://example.org/source"}};
function withGuidance(info){
  return readCollection({...fixture,items:[{...fixture.items[0],editorial:info},...fixture.items.slice(1)]});
}
assert.deepEqual(withGuidance(editorial).items[0].editorial,editorial);
for(const invalid of [{guide:[]},{watch:""},{cue:{...editorial.cue,marker:"03:89"}},
    {cue:{...editorial.cue,url:"data:text/html,hello"}},{licenseUrl:"javascript:test"}]) {
  const collection=withGuidance({...editorial,...invalid});
  assert.equal(collection.items.length,19);
  assert.equal(collection.items[0].editorial,undefined);
}
const pilot=read("app/trilhas/tematicas/[numero]/validacao/page.tsx");
assert.match(pilot,/numero!=="01"[\s\S]+thematicAccess\(numero\)[\s\S]+if\(!access\?\.reviewer\) redirect/);
assert.doesNotMatch(read("app/trilhas/tematicas/[numero]/validacao/Review.tsx"),/localStorage|sessionStorage|fetch\(|savePhase/);
console.log("OK: revisão restrita, roteiro opcional e referências de curadoria.");

for (const [published,reviewer,expected] of [
  [false,false,false],[false,true,true],[true,false,true],[true,true,true],
  [null,false,false],["true",false,false],[false,undefined,false]
]) assert.equal(canOpenEdition(published,reviewer),expected);
assert.ok(access.includes('can(role,"tracks:read")'));
assert.ok(access.includes("document - 'publication'"));
assert.ok(access.includes("publication,revision"));
assert.ok(access.includes("publication,audience"));
assert.equal(access.split("!canOpenEdition(edition.published,reviewer)").length-1,2);
const journey=read("app/trilhas/tematicas/Journey.tsx");
assert.match(journey,/<section id="videos"[\s\S]*<TrailVideoGrid[\s\S]*href:video.source[\s\S]*reviewer && <aside/);
assert.ok(journey.includes('media={{id:"videos"'));
assert.ok(journey.includes('{reviewer && pilot && ed?.guide'));
const catalogue=read("app/trilhas/tematicas/page.tsx");
assert.match(catalogue,/thematicAccess\(\)[\s\S]+if \(!access\)[\s\S]+access.items.map[\s\S]+video:\{title:video.title,credit:video.credit,image:video.image,source:video.source\}/);
assert.doesNotMatch(catalogue,/editorial\?*\.(alternative|watch|cue|policy|bookNote)/);
assert.match(read("app/trilhas/tematicas/Catalogue.tsx"),/href=\{c.video.source\} target="_blank" rel="noopener noreferrer"/);
// Every page uses the shared header, either directly or through a trail template.
const header = read("app/components/LibraryHeader.tsx");
assert.match(header, /<BrandLogo\s*\/>\s*<Link className="thematic-shortcut" href=\{publicPage \? THEMATIC_LOGIN : THEMATIC_PATH\}/);
assert.match(header, /prefetch=\{false\}>[\s\S]+Trilhas temáticas\s*<\/Link>\s*\{children\}/);
assert.doesNotMatch(read("app/components/HomeNavigation.tsx"), /THEMATIC_LOGIN|Trilhas temáticas/);
assert.ok(read("app/page.tsx").includes("href={THEMATIC_LOGIN}"));
const directHeader = file => assert.match(read(file), /<LibraryHeader[\s>]/,file);
for (const file of readdirSync(new URL("../app/",import.meta.url),{recursive:true})) {
  const path = file.replaceAll("\\", "/");
  if (path !== "page.tsx" && !path.endsWith("/page.tsx")) continue;
  const page = read("app/" + path);
  if (/^((painel|arquivos|trilhas)\/)/.test(path)) {
    assert.match(page, /<(LibraryHeader|LearningTrail|Journey|Catalogue)[\s>]/,path);
    assert.doesNotMatch(page, /<LibraryHeader[^>]* publicPage/,path);
  } else {
    assert.match(page, /<LibraryHeader publicPage/,path);
  }
}
directHeader("app/not-found.tsx");
directHeader("app/components/LearningTrail.tsx");
directHeader("app/trilhas/tematicas/Catalogue.tsx");
assert.match(read("app/trilhas/tematicas/Catalogue.tsx"), /<LibraryHeader current=\{!videosOnly\}>/);
assert.ok(read("app/trilhas/tematicas/Journey.tsx").includes("<LearningTrail "));
assert.ok(read("app/components/IndividualTrail.tsx").includes("<LearningTrail "));
assert.ok(read("app/page.tsx").includes("href={THEMATIC_VIDEO_LOGIN}"));
assert.match(read("app/painel/page.tsx"),/thematic && <Link[^>]*href=\{THEMATIC_PATH\}[\s\S]*thematic && <Link[^>]*href=\{THEMATIC_VIDEOS\}/);
assert.deepEqual(thematicEntry("tematicas","videos"),{path:THEMATIC_VIDEOS,login:"/entrar?estudo=tematicas&recurso=videos"});
for (const unsafe of ["//example.org","09#campo","20","01/validacao","../",["videos"]]) {
  assert.deepEqual(thematicEntry("tematicas",unsafe),{path:THEMATIC_PATH,login:"/entrar?estudo=tematicas"});
  assert.equal(thematicEntry(unsafe,"videos"),null);
}
console.log("OK: edição de membros, catálogo, atividades, revisão e materiais reservados.");

import { resumeTheme } from "../lib/learning-progress.ts";
import { worksheet, validAnswers, FIELD_LIMIT } from "../lib/thematic-worksheets.ts";
const lab={scene:"A",solo1:"B",solo2:"C",turn:"D",focus:"E",outcome:"F",product:"G",impact:"H",
  atlas:[{row:2,name:"Teste",chapter:"I",near:false,also:[]}],fields:["A","B","C","D"]};
const withLab={...fixture,sources:{...fixture.sources,c:{...source,url:"https://example.org/3"}},
  items:[{...fixture.items[0],lab,sources:["a","b","c"]},...fixture.items.slice(1)]};
const first=readCollection(withLab).items[0];
assert.deepEqual(first.lab,lab);
for(const change of [{atlas:[]},{atlas:[{...lab.atlas[0],row:"2"}]},{turn:""},{fields:["A"]}]){
  const invalid={...withLab,items:[{...first,lab:{...lab,...change}},...fixture.items.slice(1)]};
  assert.equal(readCollection(invalid).items[0].lab,undefined);
}
assert.deepEqual(phases.map(([id])=>worksheet(first,id)?.fields.length??0),[0,0,5,3,8,5]);
const sheet=worksheet(first,"campo");
assert.ok(validAnswers(sheet,{first:"A",second:"B",result:""}));
for(const answers of [null,[],{first:11},{first:"a".repeat(FIELD_LIMIT+1)},{first:"\0"},{revision:"1"},{constructor:"x"}]){
  assert.equal(validAnswers(sheet,answers),false);
}
assert.equal(validAnswers(undefined,{first:"x"}),false);
assert.equal(validAnswers(undefined,{}),true);
const began={phase:"presenca",completed:true,individual:true};
assert.deepEqual(resumeTheme([]),{done:[],target:"",individual:false});
assert.deepEqual(resumeTheme([began]),{done:["presenca"],target:"clareira",individual:true});
assert.deepEqual(resumeTheme([{phase:"campo",completed:false,individual:false},began]),
  {done:["presenca"],target:"campo",individual:false});
assert.equal(resumeTheme(phases.map(([phase])=>({...began,phase}))).target,"");
console.log("OK: atividades, validação das fichas, retomada de rascunhos e modalidade.");

const customSheet={title:"Ficha",fields:["first","detail1","second","result"].map(id=>({id,label:"Etapa "+id}))};
function getPracticeSheet(candidate) {
  const next=readCollection({...withLab,items:[{...first,lab:{...lab,sheet:candidate}},...fixture.items.slice(1)]});
  return worksheet(next.items[0],"campo");
}
const expanded=getPracticeSheet(customSheet);
assert.deepEqual(expanded,customSheet);
assert.ok(validAnswers(expanded,{first:"A",second:"B",result:"C",detail1:"D"}));
assert.ok(validAnswers(expanded,{first:"A",second:"B",result:"C"}));
assert.equal(validAnswers(expanded,{detail2:"X"}),false);
assert.equal(validAnswers(worksheet(first,"ciclo"),{detail1:"X"}),false);
for (const invalid of [null,{}, {...customSheet,fields:customSheet.fields.slice(1)},
  {...customSheet,fields:[...customSheet.fields,customSheet.fields[0]]},
  {...customSheet,fields:[...customSheet.fields,{id:"constructor",label:"X"}]},
  {...customSheet,fields:[...customSheet.fields,{id:"detail2",label:""}]}]) {
  assert.deepEqual(getPracticeSheet(invalid),sheet);
}
console.log("OK: fichas específicas, respostas anteriores e campos inválidos.");
const extra={title:"Edição de teste",url:"https://example.org/demo",note:"Apenas para conferência."};
assert.deepEqual(withGuidance({...editorial,alternative:extra}).items[0].editorial.alternative,extra);
assert.deepEqual(withGuidance({...editorial,alternative:{...extra,url:"javascript:test"}}).items[0].editorial,editorial);
assert.match(journey,/reviewer && <aside aria-label="Curadoria do vídeo">[\s\S]*ed\?\.alternative[\s\S]*<VideoCheck[\s\S]*<\/aside>}/);
assert.doesNotMatch(read("app/trilhas/tematicas/VideoCheck.tsx"),/localStorage|sessionStorage|fetch\(|savePhase/);
