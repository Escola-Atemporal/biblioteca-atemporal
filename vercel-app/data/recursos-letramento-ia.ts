// Public sources cited in the course's reading map. Private file URLs come from the server only.
import type { TrailBook, TrailVideo } from "../app/components/TrailResourceCards";
import type { Reading } from "../lib/letramento-ia";

const joyTalk = "https://www.ted.com/talks/joy_buolamwini_how_i_m_fighting_bias_in_algorithms";
const joyRecording = "https://www.youtube.com/watch?v=UG_X_7g63rY";
const sayadPDF = "https://www.palavraaberta.org.br/docs/01-Palavra-Aberta-A-inteligencia-artificial-DIGITAL.pdf";

const mapVideos: TrailVideo[] = [
  {
    href: "https://www.youtube.com/watch?v=Ev54yqLy-tY", image: "https://img.youtube.com/vi/Ev54yqLy-tY/hqdefault.jpg",
    creator: "ACT Unicamp · Aula 1", title: "Introdução à inteligência artificial",
    topic: "Reconhecer onde a IA participa", observation: "Escolha dois exemplos da aula e identifique a tarefa que a tecnologia realiza em cada um.",
    question: "Que teste permitiria perceber um erro em cada exemplo?",
  }, {
    href: "https://www.youtube.com/watch?v=TA9Ade_oLVg", image: "https://img.youtube.com/vi/TA9Ade_oLVg/hqdefault.jpg",
    creator: "ACT Unicamp · Aula 4", title: "Revisão de resumos",
    topic: "Conferir uma síntese com as fontes", observation: "Retome as três entrevistas do segundo encontro. Compare uma afirmação do resumo com as palavras da pessoa entrevistada.",
    question: "Qual frase da entrevista devolve à síntese uma condição que se perdeu?",
  }, {
    href: "https://www.youtube.com/watch?v=0pEQEYZbe_U", image: "https://img.youtube.com/vi/0pEQEYZbe_U/hqdefault.jpg",
    creator: "Liderança Atemporal · Escola Atemporal", title: "IA no RH com Fernando Sollak",
    topic: "Delegação e responsabilidade humana", observation: "No segundo episódio da terceira temporada, acompanhe a conversa sobre o papel das pessoas nas decisões de RH apoiadas por IA.",
    question: "Que tarefa você delegaria e quem teria autoridade para corrigir o resultado?",
  }, {
    href: joyTalk + "?view=transcript", image: "https://img.youtube.com/vi/UG_X_7g63rY/hqdefault.jpg",
    creator: "Joy Buolamwini · TED", title: "How I’m fighting bias in algorithms",
    topic: "Vieses no reconhecimento facial", observation: "A pesquisadora descreve o que ocorreu quando um sistema de análise facial teve dificuldade para reconhecer o seu rosto.",
    question: "Que experiência pode ficar escondida quando uma equipe olha apenas para a precisão média?",
  },
];

const mapBooks: TrailBook[] = [
  {
    titulo: "Inteligência artificial e pensamento crítico", tipo: "LIVRO", capa: "Olhar crítico", tom: "violet",
    autor: "Alexandre Le Voci Sayad", instituicao: "Instituto Palavra Aberta", ano: "2023", idioma: "Português",
    formato: "PDF", categoria: "Educação midiática", urlDownload: sayadPDF,
    urlFonte: "https://www.palavraaberta.org.br/noticias/livro-discute-a-relacao-entre-inteligencia-artificial-e-pensamento-critico",
    acaoFonte: "Ver publicação", resumo: "Uma leitura sobre o papel do pensamento crítico na educação midiática diante da inteligência artificial.",
    recomendacao: "No segundo encontro, confronte uma frase do resumo com as falas originais e marque a mudança de sentido.",
    pergunta: "O que você perguntaria antes de compartilhar essa síntese?",
  }, {
    titulo: "Racismo algorítmico", tipo: "LIVRO", capa: "Viés e decisão", tom: "green",
    autor: "Tarcízio Silva", idioma: "Português", categoria: "Discriminação algorítmica",
    urlFonte: "https://tarciziosilva.com.br/blog/livros/livro-racismo-algoritmico/", acaoFonte: "Consultar obra",
    resumo: "O autor investiga como tecnologias digitais podem reproduzir discriminações em situações como reconhecimento facial e classificação de pessoas.",
    recomendacao: "Retome o caso de seleção do terceiro encontro e identifique quem pode perceber um erro e quem pode corrigi-lo.",
    pergunta: "Como uma pessoa afetada poderia contestar a decisão e receber uma resposta compreensível?",
  }, {
    titulo: "Marco referencial de competências em IA para professores", tipo: "GUIA", capa: "IA e educação", tom: "blue",
    autor: "Fengchun Miao e Mutlu Cukurova", instituicao: "UNESCO", ano: "2024", idioma: "Português",
    categoria: "Formação de educadores", urlFonte: "https://www.unesco.org/pt/articles/marco-referencial-de-competencias-em-ia-para-professores",
    acaoFonte: "Abrir publicação", resumo: "O guia relaciona os conhecimentos, as habilidades e os valores que os educadores mobilizam ao trabalhar com IA.",
    recomendacao: "Escolha uma habilidade que o estudante deverá demonstrar sozinho e planeje uma intervenção que lhe dê uma pista.",
    pergunta: "Que parte do raciocínio precisa continuar nas mãos do estudante?",
  },
];

function youtubeId(url: URL) {
  const host = url.hostname.replace(/^(www\.|m\.)/, "");
  const parts = url.pathname.split("/");
  let id: string | null = null;
  if (host === "youtu.be") id = parts[1];
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (parts[1] === "watch") id = url.searchParams.get("v");
    if (["embed", "live", "shorts"].includes(parts[1])) id = parts[2];
  }
  return id && /^[\w-]{11}$/.test(id) ? id : undefined;
}

function key(href: string) {
  const url = new URL(href);
  if (url.hostname.replace(/^www\./, "") === "ted.com" && url.pathname.replace(/\/(transcript\/?)?$/, "") === new URL(joyTalk).pathname)
    return youtubeId(new URL(joyRecording))!;
  const videoId = youtubeId(url);
  if (videoId) return videoId;
  url.hash = "";
  for (const param of [...url.searchParams.keys()]) {
    if (param.startsWith("utm_") || ["usp", "hub", "view", "si"].includes(param)) url.searchParams.delete(param);
  }
  return url.href.replace(/\/$/, "");
}

const videoLookup = new Map(mapVideos.map(v => [key(v.href), v]));
const bookLookup = new Map(mapBooks.flatMap(b =>
  [b.urlFonte, ...(b.urlDownload ? [b.urlDownload] : [])].map(href => [key(href), b] as const)));

export function asBook(item: Reading, index: number): TrailBook {
  const known = bookLookup.get(key(item.url));
  if (known) {
    const direct = known.urlDownload && key(item.url) === key(known.urlDownload);
    return { ...known, titulo: item.title, resumo: item.description,
      urlDownload: direct ? item.url : known.urlDownload, urlFonte: direct ? known.urlFonte : item.url };
  }
  const url = new URL(item.url);
  const pdf = /\.pdf$/i.test(url.pathname);
  const drivePDF = url.hostname === "drive.google.com" && /\bpdf\b/i.test(item.title);
  const document = url.hostname === "docs.google.com" && url.pathname.startsWith("/document/");
  const workbook = /caderno/i.test(item.title);
  const label = workbook ? "Caderno de prática" : /facilita/i.test(item.title) ? "Facilitação" :
    /mapa de fontes/i.test(item.title) ? "Mapa de fontes" : /autoria/i.test(item.title) ? "Autoria e IA" :
    /liderar/i.test(item.title) ? "Liderança e IA" : /guia/i.test(item.title) ? "Guia de estudo" : "Leitura de apoio";
  return {
    titulo: item.title, resumo: item.description, capa: label, tom: ["violet", "green", "blue", "orange", "pink"][index % 5],
    tipo: workbook ? "CADERNO" : "MATERIAL DE ESTUDO", formato: pdf || drivePDF ? "PDF" : document ? "DOCUMENTO" : undefined,
    urlFonte: item.url, urlDownload: pdf ? item.url : undefined,
    acaoFonte: drivePDF ? "Abrir PDF no Drive" : workbook ? "Abrir caderno" : document ? "Abrir documento" : "Abrir material",
  };
}

// Expand the public links in the map only when the map itself is included in the reader's material.
export function trailResources(references: Reading[], materials: Reading[]) {
  const books = new Map<string, TrailBook>();
  const videos = new Map<string, TrailVideo>();
  for (const item of references) {
    const resource = key(item.url);
    if (videos.has(resource)) continue;
    const url = new URL(item.url);
    const curated = videoLookup.get(resource);
    const id = youtubeId(url);
    const host = url.hostname.replace(/^(www\.|m\.)/, "");
    if (curated) {
      videos.set(resource, { ...curated, href: item.url, title: item.title, observation: item.description });
    } else if (id || (host === "ted.com" && url.pathname.startsWith("/talks/"))
      || ((host === "vimeo.com" || host === "player.vimeo.com") && /\/\d+\/?$/.test(url.pathname))) {
      videos.set(resource, { href: item.url, title: item.title, observation: item.description,
        image: id ? "https://img.youtube.com/vi/" + id + "/hqdefault.jpg" : null,
        creator: id ? "YouTube" : host === "ted.com" ? "TED" : "Vimeo",
        question: "Que afirmação do vídeo você verificaria antes de usá-la para tomar uma decisão?" });
    } else {
      const book = asBook(item, books.size);
      if (!books.has(key(book.urlFonte))) books.set(key(book.urlFonte), book);
    }
  }
  if ([...references, ...materials].some(item => /mapa de fontes/i.test(item.title))) {
    for (const book of mapBooks) if (!books.has(key(book.urlFonte))) books.set(key(book.urlFonte), book);
    for (const video of mapVideos) if (!videos.has(key(video.href))) videos.set(key(video.href), video);
  }
  return { books: [...books.values()], videos: [...videos.values()] };
}
