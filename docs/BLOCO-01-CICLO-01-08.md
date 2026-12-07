# Biblioteca Atemporal — Bloco 01 / Ciclo 01.08

**Data de controle:** 07/12/2026. **Ordem 71–80** do Bloco 01, IDs verificados na aba `Bloco 01` e no cadastro principal `900 melhorias`.

## Rastreabilidade dos dez IDs

| ID | Tema original | Evidência criada ou aproveitada | Situação para homologação |
|---|---|---|---|
| ATM-071 | Gate de qualidade antes de publicar — implementação | CI de web já valida autenticação, autorização, formas, JWT, PostgreSQL fictício e rotas privadas; reforçada com teste de smoke público após build | Parcial: falta branch protection e release Render protegido |
| ATM-072 | Gate de qualidade — validação contínua | `vercel-app/.github` (workflow `verificar-biblioteca.yml`), `post-deploy-smoke.mjs` e CI local com cenário negativo | Testes repetíveis, não garantem bloqueio real do merge |
| ATM-085 | Smoke após deploy — especificação | Contrato e gatilhos descritos abaixo; `scripts/post-deploy-smoke.mjs` | Especificação em branch; revisão operacional pendente |
| ATM-086 | Smoke após deploy — implementação | Novo workflow `.github/workflows/post-deploy-smoke.yml`, ativado **somente manualmente**, e script de GET ao domínio institucional | Parcial; não está ligado automaticamente ao webhook do Render |
| ATM-087 | Smoke após deploy — validação | `scripts/test-post-deploy-smoke.mjs` (bloqueia domínio falso, credenciais e modo CI indevido), execução contra Next.js descartável | CI aprovada quando workflow concluir; smoke do site publicado não executado |
| ATM-088 | Regra de bloqueio por regressão crítica — especificação | Falhas impeditivas de auth, dados e pacote Pages documentadas abaixo | Critérios em branch; aprovação de governança pendente |
| ATM-089 | Bloqueio de publicação — implementação | `.github/workflows/pages.yml` valida pacote `_site` exato antes de upload; job de deploy só em `main` | Parcial: Render e GitHub branch protection ainda não possuem gate institucional comprovado |
| ATM-090 | Bloqueio de publicação — validação | `scripts/test-public-artifact.mjs` com injeção de arquivo privado, symlink, alteração e ausência; `test-public-catalog.mjs` | Testes sintéticos do Pages, sem publicação real |
| ATM-004 | Fronteira público/privado — especificação | Contrato `scripts/public-catalog-policy.mjs`: seis temas, chave estrita, sem e-mail, credenciais ou documentos internos; agora inventário do pacote | Especificação técnica, revisão editorial pendente |
| ATM-005 | Fronteira público/privado — implementação | `scripts/verify-public-artifact.mjs` confere apenas `index.html`, `acervo.html`, `.nojekyll`, `data/catalogo-publico.json` e igualdade com fontes revisadas | Implementado em branch, sem GitHub Pages/Render publicado |

## Gate 1 — Público e privado

O catálogo estático do GitHub Pages é uma **demonstração** com seis descrições temáticas e não se confunde com a plataforma autenticada no Render. O pacote permitido contém **exatamente quatro arquivos** e nenhum arquivo extra. A validação de `_site`:

1. rejeita outros nomes, subdiretórios e symlinks;
2. exige que cada arquivo publicado seja byte a byte igual ao mesmo arquivo do repositório validado;
3. confere `JSON` e a correspondência com a cópia publicamente aprovada no Next.js;
4. reaproveita as regras anteriores que impedem o vazamento de chaves, e-mails e endereços privados no catálogo;
5. roda **antes de enviar o artifact** no job `deploy`, além de um ensaio isolado no job `validate-public`.

**Limite:** arquivos externos do Google Drive, dados Neon e layouts privados não são incluídos no GitHub Pages por esse workflow; isso não substitui a revisão de direitos autorais, LGPD, identidade e políticas de publicação.

## Gate 2 — Smoke somente leitura após deploy

`scripts/post-deploy-smoke.mjs` aceita um único domínio público permitido:
`https://biblioteca-atemporal-institucional.onrender.com`.

- Executa apenas `GET` para homepage, `/entrar`, `/api/health`, `/painel` e `/api/private/status`.
- Não segue redirects e verifica se áreas privadas negam visitantes anônimos.
- Exige contrato JSON de health `{"service":"biblioteca-web","status":"ok"}`, `no-store`, `nosniff`.
- Não usa cookie, OAuth, e-mail, token, senha nem envia formulários. Não verifica o conteúdo de membros.
- Em CI, somente `http://127.0.0.1:3789` com flags exclusivas e **sem AUTH_SECRET/DATABASE_URL**.
- Nenhuma rede externa é chamada pela execução CI de smoke local. Os dados de status/resultados não carregam informações pessoais.
- Workflow `.github/workflows/post-deploy-smoke.yml` contém apenas `workflow_dispatch` (manual), **não webhook e não dispara automaticamente após um deploy Render**.

**Limite:** a verificação de páginas públicas e negação ao anônimo não garante login funcional, prontidão do Neon, e-mail real nem desempenho. A execução manual em produção é posterior a um deploy real autorizado e não será feita neste ciclo.

## Gate 3 — Regressões críticas

Uma falha de qualquer item abaixo deve bloquear a **recomendação** de publicar e precisa de revisão humana: build/TypeScript, autorização de membro/curador/admin, redefinição de senha, invalidação de sessão, teste de banco fictício, privacidade do pacote Pages, fluxo de autenticação e prova de backup/restauração real. Quando o Render/Neon não foi testado, sinalizar `não homologado`, não `aprovado`.

- Workflows do GitHub falham com exit code não-zero em regressões reproduzidas no teste.
- Não confundir isso com **bloqueio de merge efetivo**: somente regras de proteção de branch, workflows obrigatórios, aprovação de revisores e permissões do Render podem impor a política na produção.
- O PR nº 29 adicionou pré-check **somente offline** que nunca autoriza deploy.
- Antes de publicar, checar todos os PRs encadeados, backups protegidos, restore isolado do Neon, metadados atuais dos serviços, aprovação operacional e QA visual.

## Continuidade, custos e segurança

As ações deste ciclo são mudanças de branch. Não há criação de recursos pagos, backup externo, restore Neon, envio Gmail, alteração de credenciais reais, deploy Render ou publicação de arquivos privados. A integração completa, a proteção real da branch `main` e a ligação do smoke ao evento de deploy seguem pendentes de aprovação.

**Critério de saída do ciclo:** CI do pacote Pages, testes negativos de fronteira, build Next.js, smoke local, revisão dos itens ATM-071–072/085–090/004–005. Isso dá evidência técnica do lote, **não aceite de produção**.
