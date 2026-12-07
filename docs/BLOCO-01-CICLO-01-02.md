# Biblioteca Atemporal — Bloco 01 / Ciclo 01.02

**Data:** 07/12/2026 · **100 melhorias no Bloco 01** · **Ciclo 01.02: IDs ATM-119, ATM-120, ATM-121, ATM-122, ATM-123, ATM-124, ATM-125, ATM-126, ATM-127 e ATM-128**.

A referência de status continua sendo a aba `900 melhorias` da planilha-mestre.
Esta entrega complementa o PR #23, que complementa o PR #22. **Nenhum código foi colocado em produção.**

## Rastreabilidade das dez melhorias

| ID | Proposta do backlog | Evidência verificável | Condição |
|---|---|---|---|
| ATM-119 | Implementação de auditoria de autenticação | `lib/auth-audit.ts`, `auth.ts`, `lib/password-login.ts` | Implementação limitada aos eventos de login; revisão e homologação pendentes |
| ATM-120 | Validação contínua da auditoria | `scripts/http-persistent-access.mjs` (HTTP + PostgreSQL efêmero) | Aguardar CI, política de retenção e observabilidade |
| ATM-121 | Especificação da matriz RBAC | Cinco capacidades e três papéis em `lib/permissions.ts`; seção RBAC abaixo | Especificação técnica criada; aprovação institucional pendente |
| ATM-122 | Implementação da matriz RBAC | Estrutura existente `lib/permissions.ts`, `lib/access.ts`, `lib/individual-access.ts` | Existente, não reimplementada; revisão de abrangência pendente |
| ATM-123 | Validação da matriz RBAC | `tests/permissions.test.mjs` e `scripts/test-trail-rbac.mjs` | Verificação de código e testes HTTP isolados, sem usuários reais |
| ATM-124 | Especificação de privilégio mínimo | Matriz e seção de decisões abaixo | Critérios propostos, sem aceite institucional |
| ATM-125 | Implementação de privilégio mínimo | Negação por padrão, exceções individuais de recurso, bypass administrador só por papel | Implementação existente; não cobre todos os recursos futuros |
| ATM-126 | Validação do privilégio mínimo | `test-trail-rbac.mjs`, `http-persistent-access.mjs` | Testes automáticos em homologação descartável |
| ATM-127 | Especificação de acesso por trilha e módulo | Seção Trilhas abaixo | Granularidade de módulo ainda não aprovada |
| ATM-128 | Implementação de acesso por trilha e módulo | Seis guards por trilha já existentes; novos testes de override | **Parcial: trilha sim, módulo ainda não**; precisa de schema e backup comprovado |

## Auditoria de autenticação — limites e segurança

Novos eventos implementados em `biblioteca_access_audit`:
`login_success`, `login_rejected` e `login_rate_limited`.
O evento de sucesso registra e-mail de uma conta **autenticada** (seguindo a estrutura existente da auditoria).
Tentativas rejeitadas usam identificador HMAC pseudonimizado, calculado com o segredo de autenticação,
com `target_email` nulo. `details` contém somente o provedor em lista permitida:
`credentials` ou `google`. Não são registrados senha, hash de senha, token, cookie, URL completa ou IP.

Há uma redução de eventos repetidos de falha por até 60 segundos por instância.
O rate limiter de autenticação existente também é local à instância.
**Isso não é limitação distribuída de requisições nem proteção integral contra força bruta.**

A gravação do log é best-effort: se o banco estiver indisponível, não bloqueia
por si só um acesso válido. A Escola precisa aprovar retenção, propósito,
perfis que podem consultar a auditoria, descarte seguro e monitoramento de falhas
de escrita antes de considerar a iniciativa operacionalmente completa.
Não houve alteração de esquema ou de retenção no Neon real.

## Matriz RBAC centralizada (já existente)

| Capacidade | Administrador | Curador | Experiencialista |
|---|---|---|---|
| `tracks:read` | Sim | Sim | Sim |
| `drafts:read` | Sim | Sim | Não |
| `users:manage` | Sim | Não | Não |
| `analytics:read` | Sim | Não | Não |
| `emails:manage` | Sim | Não | Não |

Visitantes não autenticados e papéis desconhecidos: negar todas as capacidades.
Exceções individuais podem conceder ou negar leitura de **rascunhos e trilhas**,
mas não podem conceder gestão de membros, indicadores ou envio de e-mail.
A autorização administrativa é determinada apenas pelo papel persistido/validado.
A revogação de conta ou de sessão deve permanecer efetiva.

## Trilhas e módulos

Todas as seis trilhas públicas da jornada possuem proteção `permittedTrail`
na página específica, além do guard geral em `/trilhas/layout.tsx`.
O novo teste HTTP usa banco fictício para negar e depois restaurar o acesso
à Trilha 02 com uma alteração de `biblioteca_access_overrides`, reutilizando a sessão.

**Acesso individual por módulo interno não está implementado.**
O esquema atual de overrides permite `drafts:read` e as seis chaves
`trail:<slug>`; não suporta `module:<id>`. Ampliar o esquema
exigiria política de permissão por módulo, UI administrativa, migração
compatível e restauração comprovada do Neon em banco isolado.
A intervenção não foi autorizada nem realizada neste ciclo.

## Critérios antes de concluir o ciclo

- Aprovação de build, testes RBAC, HTTP de login e cenários de persistência de audit/eventos.
- Inspeção da lista de eventos, minimização de dados e retenção/LGPD com a Escola.
- Teste isolado da matriz com perfis reais autorizados em homologação, sem dados de participantes.
- Garantir que logs e relatórios não exponham credenciais nem dados de erro do banco.
- Validar política de autorização de módulos antes de alterar banco ou telas.
- PR revisado; testes de recuperação, login e backup preservados; sem custos novos.

**Situação:** alteração em branch/PR, pendente de aprovação, sem deploy Render.
