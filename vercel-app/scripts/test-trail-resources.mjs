import assert from "node:assert/strict";
import { asBook, trailResources } from "../data/recursos-letramento-ia.ts";

const item = (title, url) => ({ title, url, description: "Orientação do acervo." });
const map = item("Mapa de fontes e livros", "https://example.org/mapa");
const lesson = item("Aula 1", "https://youtu.be/Ev54yqLy-tY?t=20");
const duplicate = item("Aula 1", "https://www.youtube.com/watch?v=Ev54yqLy-tY");
const doc = item("Caderno do participante", "https://docs.google.com/document/d/exemplo/edit");
const direct = item("Guia", "https://example.org/guia.PDF?edicao=2");

const configured = trailResources([lesson, duplicate, direct], [doc]);
assert.equal(configured.videos.length, 1);
assert.equal(configured.books.length, 1);
assert.equal(configured.books[0].urlDownload, direct.url);
assert.equal(asBook(doc, 0).urlDownload, undefined);
assert.equal(asBook(doc, 0).urlFonte, doc.url);
assert.equal(trailResources([], []).videos.length, 0);

const expanded = trailResources([lesson, map], [doc]);
assert.equal(expanded.videos.length, 4);
assert.equal(expanded.books.length, 4);
assert.ok(expanded.videos.every(v => v.image && v.question && v.creator));
assert.equal(expanded.videos.filter(v => v.href.includes("Ev54yqLy-tY")).length, 1);
const sayad = expanded.books.find(b => b.autor === "Alexandre Le Voci Sayad");
assert.ok(sayad?.urlDownload?.endsWith(".pdf"));
assert.notEqual(sayad.urlFonte, sayad.urlDownload);
assert.equal(expanded.books.find(b => b.autor === "Tarcízio Silva")?.urlDownload, undefined);
assert.equal(trailResources([item("Edição em PDF", sayad.urlDownload), item("Registro", sayad.urlFonte)], [map]).books.length, 3);
assert.equal(trailResources([item("Palestra", "https://www.youtube.com/watch?v=UG_X_7g63rY")], [map]).videos.length, 4);
assert.equal(trailResources([item("Canal", "https://www.youtube.com/@example")], []).books.length, 1);
console.log("OK: cartões, fontes, acesso direto e referências audiovisuais da Trilha 07.");
