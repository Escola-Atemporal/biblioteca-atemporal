/**
 * Regression tests for learning trail catalog and progress sections.
 * Uses only the real public catalog, with no database or user information.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LEARNING_TRAILS, resolveTrail, validSection, studyHref, SOLO_SECTIONS } from "../lib/learning-progress.ts";

const expectedSlugs=[
 "principios-e-discernimento",
 "emocoes-e-autoconsciencia",
 "autoconhecimento-e-habitos",
 "confianca-e-colaboracao",
 "paradoxos-da-lideranca",
 "resultados-e-legado",
 "letramento-em-ia",
 "ia-automacao-e-dados-aplicados",
 "agilidade-flexibilidade-e-resiliencia",
 "pensamento-analitico-e-sistemico",
 "pensamento-criativo",
 "lideranca-e-influencia-social",
 "curiosidade-e-aprendizagem-continua",
];
assert.deepEqual(LEARNING_TRAILS.slice(0,expectedSlugs.length).map(t=>t.slug),expectedSlugs,"As treze trilhas devem continuar registradas na ordem oficial.");
let count=1;
for(const [index,trail] of LEARNING_TRAILS.entries()) {
 assert.equal(trail.number,String(index+1).padStart(2,"0"),"A numeração deve seguir a ordem do catálogo.");
 if(index===0 || index>=6) {
   const page=readFileSync(new URL(`../app/trilhas/${trail.slug}/page.tsx`,import.meta.url),"utf8");
   assert.match(page,/<LearningTrail\b/,trail.slug+" deve usar o modelo de Princípios e Discernimento.");
   count++;
 }
 count++;
 assert.equal(resolveTrail(trail.slug)?.slug,trail.slug,trail.slug+" precisa ser identificavel.");
 count++;
 assert.ok(trail.sections.length>=5,trail.slug+" precisa possuir percurso editorial.");
 count++;
 const ids=trail.sections.map(([id])=>id);
 assert.equal(new Set(ids).size,ids.length,"Secoes nao podem repetir IDs: "+trail.slug);
 count++;
 for(const [id,label] of trail.sections) {
   assert.equal(validSection(trail.slug,id),true,"Secao legitima deve ser reconhecida: "+trail.slug+"/"+id);
   assert.equal(Boolean(label.trim()),true,"Toda secao precisa ter rotulo: "+trail.slug+"/"+id);
   count+=2;
 }
 for(const invalid of ["","__invalid__","../../painel","bibliografia-filtros"]) {
   // bibliografia-filtros eh uma ancora de componente, nao uma etapa do progresso.
   assert.equal(validSection(trail.slug,invalid),false,"Etapa nao reconhecida precisa ser recusada: "+trail.slug+"/"+invalid);
   count++;
 }
}
for (const trail of LEARNING_TRAILS) {
  const individual = ["07", "08", "09", "10", "11", "12", "13"].includes(trail.number);
  for (const [id] of SOLO_SECTIONS) {
    assert.equal(validSection(trail.slug,id),individual);
    if (individual) assert.equal(studyHref(trail.slug,id),"/trilhas/"+trail.slug+"?modo=individual#"+id);
  }
  const section = trail.sections[0][0];
  assert.equal(studyHref(trail.slug, section), "/trilhas/"+trail.slug+"#"+section);
}
assert.equal(resolveTrail("__invalid__"),undefined);
assert.equal(validSection("__invalid__","investigacao"),false);
count+=2;
console.log("OK: "+count+" verificacoes reais do catalogo e secoes de progresso.");
