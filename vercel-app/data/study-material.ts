import type { TrailBook } from "../app/components/TrailResourceCards";
import type { Reading } from "../lib/guided-course";

export function studyMaterial(item: Reading, index: number, printable = false): TrailBook {
  const url = new URL(item.url);
  const pdf = /\.pdf$/i.test(url.pathname);
  const drivePDF = url.hostname === "drive.google.com" && /\bpdf\b/i.test(item.title);
  const driveId = drivePDF && printable ? url.pathname.match(/^\/file\/d\/([\w-]+)\/view\/?$/)?.[1] : undefined;
  const document = url.hostname === "docs.google.com" && url.pathname.startsWith("/document/");
  const id = document && printable ? url.pathname.match(/^\/document\/d\/([\w-]+)\/(?:edit|view)\/?$/)?.[1] : undefined;
  const workbook = /caderno/i.test(item.title);
  const label = workbook ? "Caderno de prática" : /facilita/i.test(item.title) ? "Facilitação" :
    /mapa de fontes/i.test(item.title) ? "Mapa de fontes" : /autoria/i.test(item.title) ? "Autoria e IA" :
    /liderar/i.test(item.title) ? "Liderança e IA" : /guia/i.test(item.title) ? "Guia de estudo" : "Leitura de apoio";
  return {
    titulo: item.title, resumo: item.description, capa: label, tom: ["violet", "green", "blue", "orange", "pink"][index % 5],
    tipo: workbook ? "CADERNO" : "MATERIAL DE ESTUDO", formato: pdf || drivePDF ? "PDF" : id ? "DOCUMENTO / PDF" : document ? "DOCUMENTO" : undefined,
    urlFonte: item.url, urlDownload: pdf ? item.url : driveId ? "https://drive.usercontent.google.com/download?export=download&id=" + driveId : id ? "https://docs.google.com/document/d/" + id + "/export?format=pdf" : undefined,
    acaoFonte: drivePDF ? "Abrir PDF no Drive" : workbook ? (document ? "Abrir caderno editável" : "Abrir caderno") : document ? "Abrir documento" : "Abrir material",
  };
}
