/**
 * Biblioteca Atemporal — checagem de proveniencia visual.
 *
 * Executada em prebuild pela CI e pelo Render. Apenas imagens oficiais
 * catalogadas em data/origens-visuais.json podem compor as paginas.
 * As miniaturas reais de videos do YouTube sao uma excecao explicita,
 * somente quando seu video esta citado no codigo.
 *
 * Este verificador nao faz scraping nem coleta fotos.
 * A curadoria humana deve verificar a fonte antes de aprovar novos arquivos.
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const manifest = JSON.parse(readFileSync(join(root, "data", "origens-visuais.json"), "utf8"));
const approved = new Set(manifest.imagens.map((item) => item.url));
const files = [];

function scan(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      scan(full);
    } else if (/\.(?:tsx?|jsx?|css)$/.test(entry.name)) {
      files.push(full);
    }
  }
}

scan(join(root, "app"));
scan(join(root, "data"));

const documents = files.map((file) => ({
  path: relative(root, file),
  text: readFileSync(file, "utf8"),
}));
const allText = documents.map(({ text }) => text).join("\n");
const youtubeIds = new Set(
  [...allText.matchAll(/https?:\/\/(?:www\.)?youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})/g)]
    .map((match) => match[1])
);
const violations = [];
const signature = manifest.assinaturaInstitucional;
const signatureBytes = readFileSync(join(root, "public", signature.arquivo));
if (createHash("sha256").update(signatureBytes).digest("hex") !== signature.sha256) {
  violations.push("A assinatura cromática difere da arte registrada no manual institucional.");
}
// As capas são versões WebP de imagens institucionais registradas no catálogo.
const covers = new Set();
for (const { capaCatalogo } of manifest.imagens) {
  if (!capaCatalogo) continue;
  covers.add(capaCatalogo.arquivo);
  const bytes = readFileSync(join(root, "public", capaCatalogo.arquivo));
  if (createHash("sha256").update(bytes).digest("hex") !== capaCatalogo.sha256) {
    violations.push("Capa diferente do arquivo registrado: " + capaCatalogo.arquivo);
  }
}
// Cartazes publicados pelos responsáveis pelas gravações fora do YouTube e do TED.
const officialPosters = new Map([
  ["https://eaulas.usp.br/portal/skins/default/video?idItem=32523",
    "https://eaulas.usp.br/portal/VMSResources/videos/images/1636943541388.JPG"],
  ["https://pt.linkedin.com/posts/escolaatemporal_valores-n%C3%A3o-se-revelam-apenas-quando-tudo-activity-7483883280547864576-26HZ",
    "https://media.licdn.com/dms/image/v2/D4D05AQGWhAByFMtw4A/videocover-high/B4DZ3aH2p7JsBM-/0/1777480987197"],
]);
const galleries = JSON.parse(readFileSync(join(root, "data/capas-materiais.json"), "utf8"));
const catalog = JSON.parse(readFileSync(join(root, "data/catalogo-publico.json"), "utf8"));
for (const { track } of catalog.items) {
  const slides = galleries[track] ?? [];
  const sources = new Set();
  for (const slide of slides) {
    if (!slide.title || !slide.credit || !slide.source || sources.has(slide.source)) {
      violations.push("Trilha " + track + ": identificação da prévia incompleta ou repetida.");
    }
    sources.add(slide.source);
    if (!/^\/capas-materiais\/[\w-]+\.webp$/.test(slide.image) || !slide.origin) {
      violations.push("Trilha " + track + ": capa sem origem em " + slide.title);
      continue;
    }
    const bytes = readFileSync(join(root, "public", slide.image));
    if (createHash("sha256").update(bytes).digest("hex") !== slide.sha256) {
      violations.push("Trilha " + track + ": miniatura alterada em " + slide.title);
    }
    if (slide.kind === "pdf") continue;
    if (slide.kind === "video") {
      const source = new URL(slide.source);
      const image = new URL(slide.origin);
      if (officialPosters.get(source.href) === image.href && allText.includes(source.href)) continue;
      const id = image.pathname.match(/^\/vi\/([\w-]{11})\/hqdefault\.jpg$/)?.[1];
      if (image.protocol === "https:" && image.hostname === "img.youtube.com" && id && youtubeIds.has(id)) {
        if (source.hostname === "www.youtube.com" && source.searchParams.get("v") === id) continue;
        // A curadoria da trilha também pode vincular a transcrição oficial da mesma gravação.
        if (source.hostname === "www.ted.com" && allText.includes(source.origin + source.pathname)) continue;
      }
      if (source.hostname === "www.ted.com" && allText.includes(source.origin + source.pathname)
        && image.protocol === "https:" && image.hostname === "pi.tedcdn.com") continue;
    }
    violations.push("Trilha " + track + ": origem da capa inválida em " + slide.title);
  }
}
let approvedCount = 0;
let previews = 0;

for (const document of documents) {
  for (const [, path] of document.text.matchAll(/["'](\/capas-trilhas\/[^"']+)["']/g)) {
    if (!covers.has(path)) violations.push(document.path + ": capa sem origem registrada: " + path);
  }
  const urls = [...document.text.matchAll(/https?:\/\/[^\s"'()<>\}\],;]+/g)].map((match) => match[0]);
  for (const raw of urls) {
    const url = raw.replace(/[.,;]+$/, "");
    if (!/\.(?:png|jpe?g|webp|gif|svg|avif)(?:[?#]|$)/i.test(url)) continue;
    if (approved.has(url)) {
      approvedCount += 1;
      continue;
    }

    const preview = url.match(/^https:\/\/img\.youtube\.com\/vi\/([A-Za-z0-9_-]{11})\/(?:hqdefault|mqdefault|sddefault|maxresdefault)\.jpg$/);
    if (preview && youtubeIds.has(preview[1])) {
      previews += 1;
      continue;
    }

    violations.push(document.path + ": imagem não cadastrada: " + url);
  }

  // Imagens relativas também precisam de origem conhecida. Adicionar foto
  // local sem documentação não pode contornar a política de proveniência.
  const relativeImages = [...document.text.matchAll(/\b(?:src|poster)\s*=\s*["'](\/[^"']+\.(?:png|jpe?g|webp|gif|svg|avif))(?:\?[^"']*)?["']/gi)];
  for (const match of relativeImages) {
    if (match[1] === signature.arquivo || covers.has(match[1])) continue;
    violations.push(document.path + ": arquivo de imagem local sem fonte oficial: " + match[1]);
  }
}

if (violations.length) {
  console.error("Política de imagens da Escola Atemporal: foram encontradas fontes não aprovadas.\n");
  for (const v of violations) console.error(" - " + v);
  console.error("\nConsultar data/origens-visuais.json e verificar a imagem diretamente no site da Escola.");
  process.exitCode = 1;
} else {
  console.log("✓ Proveniência visual aprovada: " + approvedCount + " referências institucionais, " + previews + " miniaturas de vídeos citados.");
  console.log("✓ Nenhuma fotografia não cadastrada foi detectada nos arquivos TSX/TS/CSS.");
}
