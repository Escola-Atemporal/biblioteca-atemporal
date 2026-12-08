import type { TrailBook, TrailVideo } from "../app/components/TrailResourceCards";

export const books: TrailBook[] = [
  {
    "titulo": "Storytelling com dados",
    "autor": "Cole Nussbaumer Knaflic · Alta Books",
    "capa": "Dar nome à medida",
    "categoria": "Comunicação de dados",
    "idioma": "Português",
    "tipo": "LIVRO",
    "tom": "violet",
    "resumo": "Escolha o gráfico a partir da pergunta que a coordenação precisa responder.",
    "recomendacao": "Desenhe em separado a fila em pedidos e a primeira resposta em horas. Escreva um título para cada gráfico.",
    "pergunta": "Que unidade e que período tornam a conclusão verificável?",
    "urlFonte": "https://altabooks.com.br/produto/storytelling-com-dados-2/",
    "acaoFonte": "Consultar edição"
  },
  {
    "titulo": "Pensando em sistemas",
    "autor": "Donella H. Meadows · Sextante",
    "capa": "Estoques e fluxos",
    "categoria": "Pensamento sistêmico",
    "idioma": "Português",
    "tipo": "LIVRO",
    "tom": "green",
    "resumo": "Observe como as entradas e saídas se acumulam ao longo das semanas.",
    "recomendacao": "Represente a fila inicial e os dois fluxos com os dados da primeira semana.",
    "pergunta": "O que mudaria primeiro se apenas o número de entradas aumentasse?",
    "urlFonte": "https://sextante.com.br/products/pensando-em-sistemas",
    "acaoFonte": "Consultar edição"
  },
  {
    "titulo": "Pensamento sistêmico: o novo paradigma da ciência",
    "autor": "Maria José Esteves de Vasconcellos · Papirus",
    "capa": "Quem fica no mapa?",
    "categoria": "Interdependências",
    "idioma": "Português",
    "tipo": "LIVRO",
    "tom": "blue",
    "resumo": "A escolha de quem observa influencia os limites do processo representado.",
    "recomendacao": "Refaça o mapa da fila incluindo a equipe responsável por autorizações.",
    "pergunta": "Que relação se tornou visível ao mudar a fronteira do problema?",
    "urlFonte": "https://papirus.com.br/produto/pensamento-sistemico-o-novo-paradigma-da-ciencia/",
    "acaoFonte": "Consultar edição"
  },
  {
    "titulo": "O andar do bêbado",
    "autor": "Leonard Mlodinow · Zahar",
    "capa": "Interpretar a variação",
    "categoria": "Probabilidade",
    "idioma": "Português",
    "tipo": "LIVRO",
    "tom": "orange",
    "resumo": "Examine a variação que pode acompanhar um teste de curta duração.",
    "recomendacao": "Liste outras mudanças que poderiam reduzir o saldo nos mesmos cinco dias.",
    "pergunta": "Por quanto tempo e em quais condições valeria repetir a observação?",
    "urlFonte": "https://www.companhiadasletras.com.br/livro/9788537801550/o-andar-do-bebado",
    "acaoFonte": "Consultar edição"
  },
  {
    "titulo": "The Book of Why",
    "autor": "Judea Pearl e Dana Mackenzie · Basic Books",
    "capa": "Perguntar pela causa",
    "categoria": "Inferência causal",
    "idioma": "Inglês",
    "tipo": "LIVRO",
    "tom": "pink",
    "resumo": "Formule a pergunta causal por trás de uma comparação de turmas.",
    "recomendacao": "Especifique o que precisaria saber sobre as oficinas para avaliar o efeito de mudar a mediação.",
    "pergunta": "Que informação falta quando a única medida disponível é a taxa total?",
    "urlFonte": "https://www.hachettebookgroup.com/titles/judea-pearl/the-book-of-why/9780465097616/",
    "acaoFonte": "Consultar edição"
  }
];

export const videos: TrailVideo[] = [
  {
    "title": "Associação não é causalidade",
    "creator": "Jonathan Milhomens dos Santos Lima · e-Aulas USP · Português",
    "href": "https://eaulas.usp.br/portal/skins/default/video?idItem=32523",
    "image": "/capas-materiais/video-10-usp.webp",
    "topic": "Encontro 1 · Ler uma associação",
    "observation": "Ao observar o exemplo do vídeo, pense em um fator capaz de mudar tanto o tempo de resposta quanto o saldo.",
    "question": "Que outra variável você procuraria nos protocolos?"
  },
  {
    "title": "Teoria de filas e interdependência",
    "creator": "Anibal Tavares de Azevedo · Univesp · Português",
    "href": "https://www.youtube.com/watch?v=9lPzsELu3S8",
    "image": "/capas-materiais/video-10-9lPzsELu3S8.webp",
    "topic": "Encontro 1 · Delimitar o serviço",
    "observation": "Marque quando começa e termina o serviço para quem atende e para quem pediu ajuda.",
    "question": "Qual acontecimento permite retirar o pedido da fila?"
  },
  {
    "title": "O pensamento sistêmico como novo paradigma da ciência",
    "creator": "Maria José Esteves de Vasconcellos · Enap Entrevista · Português",
    "href": "https://www.youtube.com/watch?v=fmmpQ6vLbKI",
    "image": "/capas-materiais/video-10-fmmpQ6vLbKI.webp",
    "topic": "Encontro 2 · Escolher o limite do mapa",
    "observation": "Observe como a escolha da perspectiva muda a descrição do processo.",
    "question": "Quem aguarda aprovação aparece em qual parte do seu mapa?"
  },
  {
    "title": "Got a wicked problem? First, tell me how you make toast",
    "creator": "Tom Wujec · TED · Inglês",
    "href": "https://www.ted.com/talks/tom_wujec_got_a_wicked_problem_first_tell_me_how_you_make_toast",
    "image": "/capas-materiais/video-10-wujec.webp",
    "topic": "Encontro 2 · Representar o processo",
    "observation": "Desenhe o percurso de um pedido. Refaça o desenho da perspectiva de quem precisa liberar um acesso.",
    "question": "Que dependência ficou visível na segunda versão?"
  },
  {
    "title": "Liderança Atemporal com Dagoberto Gabriel",
    "creator": "Gabriela Jardim Presto e Dagoberto Gabriel · Escola Atemporal · Português",
    "href": "https://pt.linkedin.com/posts/escolaatemporal_valores-n%C3%A3o-se-revelam-apenas-quando-tudo-activity-7483883280547864576-26HZ",
    "image": "/capas-materiais/video-10-dagoberto.webp",
    "topic": "Encontro 3 · Proteger quem sente o efeito",
    "observation": "Neste recorte do podcast, Dagoberto relata uma decisão tomada para proteger pessoas da equipe. Relacione o relato ao limite de interrupção do seu piloto.",
    "question": "Que custo para as pessoas poderia desaparecer do indicador de resultado?"
  },
  {
    "title": "The best stats you’ve ever seen",
    "creator": "Hans Rosling · TED-Ed · Inglês",
    "href": "https://www.youtube.com/watch?v=usdJgEwMinM",
    "image": "/capas-materiais/video-10-usdJgEwMinM.webp",
    "topic": "Encontro 4 · Comparar grupos",
    "observation": "Observe como Rosling mostra diferenças entre grupos. Volte à tabela das oficinas e experimente contar a história só pelo total.",
    "question": "Qual conclusão muda quando os grupos aparecem separadamente?"
  }
];
