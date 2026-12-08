import type { TrailBook, TrailVideo } from "../app/components/TrailResourceCards";

export const books: TrailBook[] = [
  {
    titulo: "Fundamentos da gestão de processos de negócio", capa: "Fluxo de trabalho", tom: "violet",
    tipo: "LIVRO", idioma: "Português", categoria: "Processos", autor: "Marlon Dumas e colaboradores",
    urlFonte: "https://loja.skeelo.com/ebooks/administracao-economia-e-negocios/industrias-e-profissoes/fundamentos-da-gestao-de-processos-de-negocio",
    acaoFonte: "Consultar edição", complemento: { href: "https://fundamentals-of-bpm.org/", label: "Materiais dos autores" },
    resumo: "Uma referência para acompanhar um processo desde a identificação do problema até a análise e a revisão do fluxo.",
    recomendacao: "Desenhe uma passagem de responsabilidade antes e depois da mudança proposta no primeiro encontro.",
    pergunta: "Como a segunda pessoa sabe o que já aconteceu com o pedido?",
  }, {
    titulo: "Data Science para Negócios", capa: "Dados e decisão", tom: "green", tipo: "LIVRO",
    autor: "Foster Provost e Tom Fawcett", idioma: "Português", categoria: "Decisão com dados",
    urlFonte: "https://altabooks.com.br/produto/data-science-para-negocios/", acaoFonte: "Consultar edição",
    resumo: "O livro ajuda a transformar um problema de trabalho em uma pergunta que os dados podem ajudar a responder.",
    recomendacao: "Escolha uma decisão do piloto e escreva que evidência mudaria sua recomendação.",
    pergunta: "Que dado ainda falta para definir a prioridade de um pedido?",
  }, {
    titulo: "Automatize tarefas maçantes com Python", capa: "Automação", tom: "blue", tipo: "LIVRO",
    autor: "Al Sweigart", idioma: "Português", categoria: "Rotinas repetitivas",
    urlFonte: "https://novatec.com.br/livros/automatize-tarefas-macantes-com-python-3ed/", acaoFonte: "Consultar edição",
    complemento: { href: "https://automatetheboringstuff.com/", label: "Ler em inglês" },
    resumo: "Exemplos de tarefas repetitivas ajudam a reconhecer o que pode ser executado por uma regra.",
    recomendacao: "Aplique a mesma instrução duas vezes a um lote com um ID repetido e compare os registros.",
    pergunta: "Como você demonstraria que a segunda execução preservou um único pedido?",
  }, {
    titulo: "Storytelling com Dados", capa: "Mostrar o efeito", tom: "orange", tipo: "LIVRO",
    autor: "Cole Nussbaumer Knaflic", idioma: "Português", categoria: "Comunicação de dados",
    urlFonte: "https://altabooks.com.br/produto/storytelling-com-dados-2/", acaoFonte: "Consultar edição",
    resumo: "Uma leitura sobre como escolher e apresentar evidências visuais para uma conversa de decisão.",
    recomendacao: "Mostre, lado a lado, o tempo de triagem e os pedidos urgentes que passaram despercebidos.",
    pergunta: "Que título ajuda a equipe a decidir se deve ampliar o piloto?",
  }, {
    titulo: "Data Feminism", capa: "Quem conta?", tom: "pink", tipo: "LIVRO", idioma: "Inglês",
    autor: "Catherine D’Ignazio e Lauren F. Klein", instituicao: "MIT Press", categoria: "Poder e dados",
    urlFonte: "https://mitpress.mit.edu/9780262044004/data-feminism/", acaoFonte: "Consultar edição aberta",
    resumo: "As autoras relacionam a produção e o uso de dados às pessoas que podem participar dessas decisões.",
    recomendacao: "Liste quem preenche o formulário, quem nunca chega a ele e quem assume o trabalho de revisão.",
    pergunta: "A experiência de quem está ausente do painel?",
  },
];

export const videos: TrailVideo[] = [
  {
    title: "Mapeamento e modelagem de processos com BPMN", creator: "Rubens Guimarães · Português",
    href: "https://www.youtube.com/watch?v=wwOupaNGYKs", image: "https://img.youtube.com/vi/wwOupaNGYKs/hqdefault.jpg",
    topic: "Encontro 1 · Desenhar o fluxo", observation: "Acompanhe um pedido em cinco passos. Marque onde muda o responsável e onde a pessoa precisa esperar.",
    question: "Em qual etapa alguém verifica se o atendimento resolveu o problema?",
  }, {
    title: "Preparação e pré-processamento de dados", creator: "Univesp · Português",
    href: "https://www.youtube.com/watch?v=pbksL5cpeSk", image: "https://img.youtube.com/vi/pbksL5cpeSk/hqdefault.jpg",
    topic: "Encontro 2 · Dados ausentes", observation: "Escolha um campo que faz falta para classificar um pedido e defina como solicitar a informação.",
    question: "Que diferença há entre a informação estar ausente e a resposta ser negativa?",
  }, {
    title: "How to record macros in Google Sheets", creator: "Google Workspace · Inglês",
    href: "https://www.youtube.com/watch?v=0zytQPHPbzI", image: "https://img.youtube.com/vi/0zytQPHPbzI/hqdefault.jpg",
    topic: "Encontro 2 · Repetir uma operação", observation: "Use uma cópia da planilha para testar o que acontece com os registros quando uma rotina é repetida.",
    question: "Que evidência mostra que o mesmo pedido foi processado uma única vez?",
  }, {
    title: "Machine Learning Fundamentals: The Confusion Matrix", creator: "StatQuest · Inglês",
    href: "https://www.youtube.com/watch?v=Kdsp6soqA7o", image: "https://img.youtube.com/vi/Kdsp6soqA7o/hqdefault.jpg",
    topic: "Encontro 3 · Avaliar a triagem", observation: "Compare a classe de referência com a sugestão da IA nos oito pedidos. Separe os tipos de erro antes de calcular qualquer percentual.",
    question: "Qual é o denominador da precisão e qual é o da cobertura?",
  }, {
    title: "Conheça a ALICE", creator: "Unacon · Português",
    href: "https://www.youtube.com/watch?v=cQRfiM4tECI", image: "https://img.youtube.com/vi/cQRfiM4tECI/hqdefault.jpg",
    topic: "Encontro 3 · Do alerta à revisão", observation: "Observe o papel da análise humana depois que a ferramenta de auditoria sinaliza um risco.",
    question: "Quem recebe o alerta e que informação precisa examinar antes de agir?",
  }, {
    title: "IA no RH com Fernando Sollak", creator: "Liderança Atemporal · Escola Atemporal",
    href: "https://www.youtube.com/watch?v=0pEQEYZbe_U", image: "https://img.youtube.com/vi/0pEQEYZbe_U/hqdefault.jpg",
    topic: "Encontro 4 · Responsabilidade pela decisão", observation: "Retome o episódio 2 da terceira temporada. Transfira a discussão sobre julgamento humano para a aprovação de uma publicação.",
    question: "Quem pode rever a recomendação da ferramenta e assumir a decisão final?",
  },
];
