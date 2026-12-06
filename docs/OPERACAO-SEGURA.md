# Operação segura — Biblioteca Atemporal

> Guia para manutenção e incidentes. Não substitui o teste de restauração ou
> a homologação dos procedimentos na infraestrutura real.

## Ambientes

- **Frontend institucional:** `biblioteca-atemporal-institucional.onrender.com`
  - `GET /api/health`: liveness do frontend, sem autenticação nem acesso ao banco
- **API administrativa:** `biblioteca-atemporal-api-institucional.onrender.com`
  - `GET /health`: processo Python ativo (não verifica dependências)
  - `GET /ready`: confirma que a API está habilitada e consegue fazer `SELECT 1` no banco; responde 503 se não estiver pronta
- **Repositório público:** contém aplicação e demonstração editorial pública; jamais incluir usuários reais, dados do banco, segredos, links de convites ou materiais restritos em commits
- **GitHub Pages:** é a demonstração estática e não equivale ao aplicativo institucional com autenticação.

## Publicação controlada

1. Criar branch a partir de `main` e abrir Pull Request.
2. Executar build Next.js, testes de RBAC, testes de backend com Postgres descartável e demais verificações relevantes.
3. Revisar os diffs, impactos de banco, compatibilidade da API e mecanismos de segurança.
4. Verificar o último commit aprovado e registrar o SHA para rollback.
5. Somente após autorização do responsável, fazer merge e programar deploy no Render.
6. Checar liveness, readiness da API, redirecionamentos de rotas privadas (sem credenciais) e fluxos autenticados em homologação.
7. Registrar a versão implantada e evidências; se falhar, interromper o rollout e reverter ao deploy anterior.

**Atenção:** os serviços institucionais foram identificados com deploy automático desligado. Merge no GitHub não equivale a publicação no Render. O workflow GitHub Pages pode publicar separadamente a demonstração pública.

## Monitoramento

- Liveness 200 indica que o processo respondeu, **não** que banco, login ou Google Drive estejam saudáveis.
- Readiness 200 indica conectividade do banco naquele instante; não garante autorização do usuário nem integridade de todos os dados.
- A auditoria automatizada anônima confirma negação de acesso a rotas privadas. Não equivale ao teste de permissões entre contas reais.
- Configurar alertas por falha repetida e latência conforme capacidade disponível; não salvar dados pessoais nos logs.
- Não habilitar teste de escrita em produção. Usar ambiente de homologação e contas fictícias.

## Banco de dados e recuperação

Antes de alterar migrações, credenciais ou configuração de banco:

1. Verificar se há backup recente, seus limites de retenção e responsável pelo acesso.
2. Provar a restauração em banco isolado, **nunca** sobre produção.
3. Documentar tabelas, extensões, usuários, permissões e dependências de produção.
4. Acordar objetivos RPO/RTO com a Escola; não declarar que existem sem validação.
5. Preferir migrações aditivas, reversíveis e compatíveis com a versão anterior.
6. Proibir cópias com dados pessoais em repositórios, issues ou relatórios públicos.

**Não há evidência neste documento de backup/restauração já validado.**

## Triagem de incidentes

- **Frontend indisponível:** consultar logs do serviço, versão de deploy e `/api/health`; avaliar rollback do último build.
- **API indisponível:** verificar `/health`; se responder 200 mas `/ready` responder 503, isolar erro de conexão/configuração sem expor segredos.
- **Banco indisponível:** preservar dados; suspender alterações de escrita e investigar pool/conexões, sem apagar recursos.
- **Acesso negado:** validar sessão, permissões por papel e exceções individuais antes de reativar contas.
- **Vazamento potencial:** interromper exposições, preservar evidências, rotacionar segredos com autorização e acionar a resposta a incidentes.

## Restrições

Não ativar funcionalidades pagas, não remover dados, não publicar em produção e não alterar credenciais sem autorização explícita. Este runbook deve ser revisto depois de cada mudança operacional.
