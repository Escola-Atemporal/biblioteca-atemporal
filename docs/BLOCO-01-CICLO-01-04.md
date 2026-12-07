# Bloco 01 / Ciclo 01.04 — Backups e continuidade da Biblioteca Atemporal

**Data:** 07/12/2026 · **10 IDs:** ATM-148, ATM-149, ATM-150, ATM-211, ATM-212, ATM-213, ATM-214, ATM-215, ATM-216, ATM-217.

Esta orientação não é uma autorização para executar backup/restauração com dados reais, mudar configuração de cobrança ou publicar código em produção.

## Evidência de infraestrutura (consulta somente leitura)

Projeto Neon: `biblioteca-atemporal` (PostgreSQL 16).
- `history_retention_seconds=21600`: janela observada de **6 horas**.
- API de snapshots do projeto: **nenhum snapshot listado** na inspeção de 07/12/2026.
- Branch principal: `protected=false` no mesmo momento.
- **Limites de evidência:** isso não demonstra inexistência de backup externo, armazenamento redundante do provedor nem restauração de dados reais.
- Neon Free anuncia uma janela de Instant Restore de seis horas. **PITR limitado a seis horas não substitui backup durável e independente**, especialmente para incidentes descobertos mais tarde.

Documentação pública do fornecedor:
https://neon.com/blog/neon-free-plan-1-gb-per-project
https://neon.com/storage

## Política proposta (exige decisão da Escola)

1. **Inventário:** responsável pela continuidade, banco exato, serviço Render consumidor, autenticação, anexos/documentos Drive, local de armazenamento, provedor e permissões administrativas.
2. **Proteção:** backup completo Postgres em destino **privado**, criptografado em trânsito e em repouso; segredos em gerenciador apropriado, sem copiar credenciais nem dados de membros para GitHub, logs, issues ou planilhas.
3. **Automatização:** somente após aprovação de destino, retenção, custos e segredos, habilitar execução recorrente com histórico verificável de sucesso/falha, alertas e revisão periódica do armazenamento. **Não há backup automático real implementado neste ciclo.**
4. **Retenção:** definir com direção e responsável pela proteção de dados períodos de retenção para cópias diárias/semanais, descarte seguro, investigação de incidentes e base legal. **Nenhuma duração de retenção institucional foi aprovada aqui.**
5. **RPO e RTO:** pactuar perda de dados máxima aceitável e tempo de recuperação necessário; medir ambos em teste efetivo antes de afirmar que os objetivos foram cumpridos.
6. **Restauração:** nunca sobrescrever a branch principal como primeira medida. Restaurar em banco/branch separado com ACL e custo aprovados, comparar integridade e volume esperado, testar login/permissions com dados fictícios ou acesso controlado, documentar rollback.
7. **Exclusão:** apagar cópias temporárias e controlar acessos; não permitir upload público nem divulgação de exportações.
8. **Separação:** o backend FastAPI de demonstração pública e o Next.js institucional podem usar esquemas diferentes. O dump/restore do backend **não prova** a restauração integral das ~22 tabelas institucionais do Neon; as duas frentes precisam de inventário.

## Requisitos antes de habilitar um cron real de backup

| Controle | Estado em 07/12/2026 | Evidência para liberar |
| --- | --- | --- |
| Janela de recuperação observada | 6h | Confirmada em metadados Neon |
| Snapshots listados | 0 | Confirmar contrato/recursos disponíveis no plano antes de criar |
| Backup independente protegido | Não verificado | Destino privado, frequência e custos aprovados |
| Restauro real isolado | Não realizado | Ensaio com registros de controle, relatório e autorização |
| Política de retenção | Não aprovada | Prazo, dono do processo, exclusão e LGPD |
| Metas RPO/RTO | Não definidas | Acordo institucional e medição do exercício |
| CI PostgreSQL 16 sintético | Já existe | Dump, archive TOC, comparação de contagens e impressões de conteúdo |
| Deploy de melhorias | Não realizado | Revisão de PR, CI e homologação antes de merge e Render |

## Procedimento de homologação (operador autorizado)

1. Confirmar workspace e projeto Neon corretos, permissões e janela de manutenção. Aprovar eventual cobrança de recursos temporários.
2. Verificar e documentar backup existente **antes** de executar testes ou migrações. Não gerar dumps para pasta compartilhada/publicamente acessível.
3. Usar recuperação em branch isolada, snapshot autorizado ou restaurar um dump criptografado em banco descartável isolado com mínimo privilégio.
4. Inventariar as tabelas e esquemas, quantidades e integridade por verificações internas, sem salvar dados pessoais em logs públicos.
5. Testar consulta e login da aplicação de homologação, sem disparar e-mails ou notificações reais.
6. Medir tempo total de recuperação e comparar ponto temporal de backup com exigência de RPO/RTO.
7. Obter aceite do responsável, registrar evidência protegida, destruir recursos de homologação depois da aprovação e registrar custos.
8. Somente então habilitar o agendamento recorrente no local apropriado e monitorar falhas.

## Segurança dos endpoints no Ciclo 01.04

- Todas as rotas `/api/admin/*` do FastAPI requerem identidade OIDC válida e papel de equipe; aprovação editorial requer administrador; respostas não podem ser armazenadas em caches HTTP e devem impedir sniffing.
- Rotas privadas Next.js dependem de sessão e papel ativo. `POST /api/private/presence` exige `Origin` válido e igual à origem real do serviço para impedir escrita com cookies enviada de outro site.
- Testes usam servidor Next.js em `localhost`, PostgreSQL 16 descartável e identidades `@example.test` — sem Neon real e sem segredos pessoais.
- Tests de backend e frontend devem cobrir casos não autenticados, papéis sem privilégio, requisições com `Origin` inexistente/malformado/externo e fluxo permitido.

## Rastreabilidade dos 10 IDs

| ID | Trabalho executado/evidência | Estado no ciclo |
| --- | --- | --- |
| ATM-148 | Matriz e documentação dos guards para FastAPI/Next.js | Especificação em branch, aceite institucional pendente |
| ATM-149 | Cabeçalhos anti-cache no FastAPI e verificação estrita de `Origin` em presença | Implementado em branch, sem deploy |
| ATM-150 | Testes com usuários sintéticos e matriz de endpoints | Validação de CI pendente/após PR |
| ATM-211 | Inventário e critérios propostos para backups automáticos | Risco e critérios verificados; política ainda não aprovada |
| ATM-212 | Automação real de backup | **Não implementada**: requer destino, sigilo e eventual custo aprovados |
| ATM-213 | Verificação real de backup automatizado | **Não realizada**: depende de ATM-212 |
| ATM-214 | Runbook de teste de restauração em ambiente isolado | Documentação entregue; sem prova com Neon real |
| ATM-215 | Verificação `pg_dump` + `pg_restore` em PostgreSQL 16 descartável já existente, reforçada com comparação de linhas | Parcial, **sem** restore Neon real |
| ATM-216 | GitHub Actions executa teste de restauração com dados fictícios | Validar CI; não comprova RPO/RTO de produção |
| ATM-217 | Proposta de retenção, titularidade e descarte seguro | Risco verificado; política ainda não aprovada |

**Critério de encerramento definitivo:** aprovação de CI, homologação em banco isolado, definição da política e da retenção, teste real de restauração autorizado e controles de dados validados. A conclusão técnica de um PR **não implica** que os 10 itens estão publicados.
