# Biblioteca Atemporal — Bloco 01 / Ciclo 01.07

**Referência: 07/12/2026 · itens 61–70 do Bloco 01**. Complementa o PR #28 e os demais ciclos anteriores. Entrega restrita a branch de revisão e testes sintéticos.

## Identificação fiel das dez melhorias

| ID | Iniciativa original | Evidência preparada | Situação |
| --- | --- | --- | --- |
| ATM-034 | 02.02 — prontidão API: especificação | Contrato `/health` versus `/ready`, respostas mínimas, limites e uso correto no Render | Documentação em branch; aceite institucional pendente |
| ATM-035 | 02.02 — prontidão API: implementação | `backend/app.py`, já possuía `/ready` com SELECT 1 e 503 genérico; agora cabeçalhos `no-store` em 200/503 | Refinamento em branch; não implantado |
| ATM-036 | 02.02 — prontidão API: validação | `backend/tests/test_api.py` com conexão fictícia, 200/503, sem vazamento e sem cache | Teste CI, não verificado em Render real |
| ATM-058 | 02.10 — rollback dos dois serviços: especificação | `docs/ROLLBACK-DOIS-SERVICOS-E-GATE-RELEASE.md` com dono, ordem humana e banco separado | Proposta técnica, revisão pendente |
| ATM-059 | 02.10 — rollback dos dois serviços: implementação | Runbook existente reforçado + `backend/scripts/release_preflight.py` (somente simula) | **Parcial**: sem reversão real no Render |
| ATM-060 | 02.10 — rollback dos dois serviços: validação contínua | `backend/tests/test_release_preflight.py` com IDs falsos, perfis trocados, flags e compatibilidade | Testes de lógica, sem ensaio de rollback real |
| ATM-061 | 03.01 — CI automática GitHub: especificação | Matriz de riscos e controles obrigatórios na checklist | Aguardando revisão institucional da política |
| ATM-062 | 03.01 — CI automática GitHub: implementação | Workflow backend existente recebe etapa `--expect-blocked` e mantém pytest/PG16 | Implementado em branch, sem alteração de proteção da main |
| ATM-063 | 03.01 — CI automática GitHub: validação | Pytest e nova etapa com checklist de CI deliberadamente bloqueado | CI é evidência técnica; não garante aprovação de merge |
| ATM-070 | 03.04 — gate de qualidade antes da publicação: especificação | 12 controles em `release_preflight.py`, documentação de política | Especificação + protótipo, não é gate real de Render |

## O que os testes comprovam

- `GET /health` comprova **liveness**; não autentica e não testa banco.
- `GET /ready` já existente verifica API administrativa habilitada e `SELECT 1` no DB. Agora respostas não são cacheáveis, incluindo 503, e a falha não revela detalhes de conexão.
- Em caso de falha de frontend, API ou dados, avaliar cada serviço separadamente. Reverter ambos somente quando justificado e aprovado pelo responsável.
- O CLI de pré-check recebe apenas um checklist local e prepara recomendação **sem acesso a rede, Render, Neon ou GitHub**. Mesmo com todas as declarações verdadeiras, nunca retorna `production_release_authorized=true`.
- A CI exige que o exemplo fictício com controles ausentes continue classificado como bloqueado; falsos positivos são reprovados.

## Não implementado e pendente

1. O verdadeiro bloqueio de merge depende de GitHub Branch Protection/Rulesets e de política de revisores, que não foi configurado aqui. Os pipelines existentes só oferecem resultados; sem regra de proteção, não são uma autorização executável.
2. O rollback físico dos dois serviços não foi realizado, e não deve ser feito em produção sem backup independente, compatibilidade de dados e janela autorizada.
3. `healthCheckPath=/ready` no Render **não foi alterado**. Pode ser inadequado se a API administrativa estiver intencionalmente desabilitada.
4. O plano de recuperação do Neon ainda não foi ensaiado com dados institucionais protegidos. O PostgreSQL 16 da CI contém apenas registros fictícios.
5. Envio real Gmail, QA visual, matriz de trilhas, proteção da main e custódia de segredos exigem homologação institucional.

## Critérios de encerramento definitivo do ciclo

- Compilação e testes de backend aprovados em CI com o commit exato do PR.
- Checklist sintético continua bloqueado; todas as razões de bloqueio são legíveis sem segredos.
- Runbook revisado pela pessoa responsável pela operação e pela proteção de dados.
- Rollback de frontend e API ensaiado separadamente em ambiente autorizado, com resultados, tempos e pós-validação registrados.
- Regras de branch protection/deploy e aprovações institucionais configuradas e verificadas.
- Backup real, restauração isolada do Neon, RPO/RTO definidos e aceite expresso antes de deploy.

**Status de implantação:** PR rascunho, sem merge, deploy, backup externo ou restauração Neon real.
