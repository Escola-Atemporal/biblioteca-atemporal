# Bloco 01 · Ciclo 01.06 — Recuperação de desastres e disponibilidade

**Data:** 07/12/2026 · **posições 51–60 do Bloco 01** · PR baseado no Ciclo 01.05.

## Dez IDs rastreados

| ID | Tema | Evidência no código | Estado técnico |
|---|---|---|---|
| ATM-228 | RPO/RTO — validação | `backend/tests/test_backup_evidence.py` (anterior), procedimento de triagem e runbook 01.06 | **Parcial**: cenários automatizados, RPO/RTO reais não medidos |
| ATM-229 | Plano de recuperação — especificação | `docs/MANUAL-CONTINGENCIA-BIBLIOTECA.md` seções 1–5, etapas A–F | Documentação preliminar em branch; aceite pendente |
| ATM-230 | Plano de recuperação — implementação | `backend/scripts/contingency_triage.py` e sequência humana em runbook | **Parcial**: não há recuperação automática ou restore Neon |
| ATM-231 | Plano de recuperação — validação | `backend/tests/test_contingency_triage.py` + CI | Automatizada apenas a classificação segura de incidentes |
| ATM-238 | Manual operacional — especificação | Definição de papéis, escalonamento, gatilhos, diagnóstico e checklist | Rascunho para revisão da Escola |
| ATM-239 | Manual operacional — implementação | Runbook + exemplo de checklist offline `docs/CONTINGENCIA-EXEMPLO-CI.json` | **Parcial**: nenhuma execução real homologada |
| ATM-240 | Manual operacional — validação | Pytest de entradas inválidas, incidentes de dados e bloqueio da produção | Testes sintéticos; treino com equipe pendente |
| ATM-031 | Health check frontend — especificação | Contrato liveness público documentado; distinto de login/readiness | Especificação para revisão |
| ATM-032 | Health check frontend — implementação | Rota `/api/health` **já existente**; ampliação de `render-keepalive.yml` | Monitor reforçado em branch, não publicado |
| ATM-033 | Health check frontend — validação | `scripts/test-operational-config.mjs` e `scripts/http-smoke.mjs` (HTTP local) | CI + monitoramento sem sessão; SLA real ainda não aferido |

## Alcance de segurança

- A ferramenta de triagem **somente lê JSON de estados não sensíveis** e emite sugestões de diagnóstico: jamais executa rede, SQL, shell, backups, restore, deploy ou chamadas ao Render/Neon.
- Nenhuma combinação de estados retorna autorização de produção.
- A distinção liveness/readiness é obrigatória. `/api/health` não confirma disponibilidade de PostgreSQL/NextAuth, nem saúde do Google Drive.
- O workflow existente de keepalive foi aprimorado para validar o contrato JSON exato, `Content-Type`, `Cache-Control: no-store` e `X-Content-Type-Options: nosniff`; **não foi criado cron adicional**.
- O plano de recuperação **não está implantado**: ausência de cópia externa independente e ensaio de restauração do Neon em isolamento impede alegar continuidade garantida.
- Um eventual teste do frontend em ambiente local não confirma uptime público; os cron jobs no GitHub precisam operar no branch principal, após revisão/merge e configuração correta.

## Aceite e liberação

- [ ] Pytest de triagem e simulações passa, incluindo dados incompletos e bloqueio do modo de produção.
- [ ] CI Next.js aprova contrato e rotas; sem acesso a credenciais reais.
- [ ] Runbook revisado, responsáveis indicados e comunicação institucional aprovada.
- [ ] Backup externo protegido, retenção/segredos e eventual custo definidos.
- [ ] Restauração real Neon testada em ambiente isolado.
- [ ] RPO/RTO alvos definidos, medidos e aceitos; Drill da equipe executado.
- [ ] Merge/deploy somente com todos os gates necessários e aprovação responsável.

**Situação:** teste técnico e documentação em branch, sem merge, deploy, backup real ou restauração no Neon.
