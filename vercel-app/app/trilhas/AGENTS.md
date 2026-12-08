# Padrão das trilhas da Biblioteca Atemporal

A referência visual e pedagógica para novas trilhas do catálogo é [Princípios e Discernimento](https://biblioteca-atemporal-institucional.onrender.com/trilhas/principios-e-discernimento). A rota `principios-e-discernimento/page.tsx` mostra o uso do modelo. A rota `letramento-em-ia/page.tsx` mostra a variante com encontros e roteiros de facilitação.

- Use `LearningTrail` para a capa, a navegação de seções, o encerramento e o rodapé. Passe o número do catálogo, a pergunta central, a introdução, uma imagem institucional autorizada com descrição e as informações reais do percurso.
- Use a abertura para apresentar o problema que o participante vai investigar. Apresente os movimentos ou encontros com `TrailSteps`. Vincule os cartões às atividades quando houver um destino.
- Organize leituras, vídeos, prática e caderno conforme o material disponível. Identifique a fonte e a finalidade de cada recurso. Apresente a aplicação no trabalho e uma indicação de continuidade.
- Para vídeos, use `TrailVideoGrid` dentro de `#videos`. Cada cartão traz a miniatura da gravação, o play amarelo, autoria, título, orientação de estudo, pergunta-guia e link para o vídeo original.
- Para PDFs, livros e cadernos, use `TrailBookShelf` numa seção `learning-books`, ou `TrailBookCard` em uma estante com filtros. Use lombada numerada, ficha de leitura e indicação clara de acesso. Só mostre a ação de baixar quando o endereço apontar para o arquivo. Inclua os metadados confirmados na fonte.
- Registre a trilha e as etapas que podem ser retomadas em `lib/learning-progress.ts`. Preserve as âncoras já usadas pelo painel e pelos links compartilhados.
- Confira as permissões no servidor antes de renderizar a página e filtre os materiais editoriais conforme o perfil. Use a lista de imagens em `data/origens-visuais.json` e os estilos compartilhados da Biblioteca.
- Valide a capa, os destinos do índice, a atividade, a retomada e a leitura em telas pequenas. Execute `npm run build` em `vercel-app`.
