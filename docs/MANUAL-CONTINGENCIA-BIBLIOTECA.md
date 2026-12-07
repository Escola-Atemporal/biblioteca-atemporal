# Biblioteca Atemporal — Manual operacional de contingência

**Versão:** rascunho técnico 01.06 · **data:** 07/12/2026 · **situação:** não homologado para desastre de produção.

> Este manual prepara decisões. Não autoriza exportação, migração, alteração de segredos,
> restauração do Neon, rollback de produção ou contratação de recursos.

## 1. Serviços e dependências

| Componente | Verificação segura | Interpretação |
| --- | --- | --- |
| Frontend institucional Render | GET `https://biblioteca-atemporal-institucional.onrender.com/` | Somente página pública |
| Liveness do frontend | GET `https://biblioteca-atemporal-institucional.onrender.com/api/health` | HTTP 200, JSON `{"service":"biblioteca-web","status":"ok"}`, `no-store` e `nosniff` |
| API administrativa Render | GET `https://biblioteca-atemporal-api-institucional.onrender.com/health` | Processo FastAPI ativo; não comprova banco |
| Readiness da API | GET `https://biblioteca-atemporal-api-institucional.onrender.com/ready` | Pode devolver 503 se admin/API/banco não estiver configurado; não anunciar incidente sem conferir configuração pretendida |
| Dados e identidade | Neon PostgreSQL + NextAuth + contas institucionais | Dependências protegidas; consultas pessoais só por responsável autorizado |
| Materiais externos | Google Drive/arquivos com permissões próprias | A recuperação do PostgreSQL não recupera arquivos Drive e suas ACLs |

**Configuração conhecida na última inspeção:** o projeto Neon tem histórico de **6 horas** e nenhuma snapshot retornada na API consultada. Isso não comprova inexistência de backup externo. Restore e backup de produção **ainda não foram homologados**.

## 2. Responsáveis e gatilhos de acionamento

A direção da Escola deve atribuir pessoas e substitutos para:
**coordenação do incidente**, **responsável técnico Render**, **responsável por Neon e dados**, **administração de identidades**, **comunicação institucional** e **responsável por privacidade/LGPD**.

Acionar o procedimento em casos de: indisponibilidade repetida das páginas essenciais;
alerta de acesso indevido; dados incorretos/desaparecidos; falha persistente de login
de administradores; suspeita de exclusão ou corrupção; perda de acesso ao Render ou Neon.
**Falha isolada do check de liveness não demonstra perda de dados.**

Não registrar senhas, tokens, cópias de dados pessoais ou URLs temporárias de convite em
issues, logs públicos, e-mails em massa ou evidências anexadas.

## 3. Diagnóstico sem causar alterações

1. **Abrir o incidente:** marcar data/hora UTC, origem da observação, impacto funcional,
   quem está coordenando e hipóteses ainda não verificadas. Não registrar dados de usuários em logs públicos.
2. **Separar os sinais:** página pública e `/api/health` (liveness);
   API `/health` (processo); API `/ready` (readiness);
   login com conta autorizada de teste, permissões e leitura de conteúdo (serviço funcional).
3. **Checar Render:** serviço frontend/API correto, último deploy, estado e erros
   sem exibir variáveis secretas. O monitor atual apenas verifica a página e o
   endpoint de liveness; **não prova que o banco esteja pronto**.
4. **Checar Neon:** apenas metadados de projeto/branch, saúde e janela disponível
   sob a conta institucional autorizada. Não executar query de escrita nem exportação
   na fase de diagnóstico.
5. **Classificar o incidente offline** com campos limitados (sem PII):
   `python backend/scripts/contingency_triage.py --checklist docs/CONTINGENCIA-EXEMPLO-CI.json`.
   O exemplo é fictício e sempre devolve recomendações, nunca liberação de produção.
6. **Escalonamento:** se houver dúvida sobre integridade, restringir mudanças de
   produção pelo processo humano autorizado, preservar evidências e comunicar
   o responsável pelos dados imediatamente.

## 4. Procedimento de recuperação de desastres — sequência obrigatória

**Etapa A — Conter:** identificar se o problema é de disponibilidade web, API,
autenticação, armazenamento ou permissões. Suspender ações de risco por decisão humana.
Evitar reinício/deploy automático como resposta a suspeita de perda de dados.

**Etapa B — Localizar ponto de recuperação:** inventariar backups e horários,
verificar origem, integridade do manifesto, acesso mínimo, criptografia e janela
disponível; confirmar que a origem inclui o esquema institucional, tabelas e
arquivos dependentes. CI sintética, por si só, **não autoriza recuperação real**.

**Etapa C — Restauração isolada:** somente com aprovação do responsável e revisão
de custos, restaurar um backup comprovado em **ambiente segregado**. Nunca restaurar
diretamente sobre a branch principal antes do ensaio. Não copiar registros reais
para GitHub Actions, arquivos públicos ou esta conversa.

**Etapa D — Validar:** conferir integridade e volume esperados por controles
internos sem imprimir dados pessoais, acesso de admin/curador/membro de teste,
sessões revogadas, áreas privadas, trilhas 01–07, formulários críticos,
permissões Drive, auditabilidade e rotas de saúde.

**Etapa E — Retomada:** documentar aprovação formal e sequência de migração/rollback
antes de qualquer troca de origem de dados, deploy ou reativação de escritas.
Registrar os horários reais para avaliar RPO/RTO e comunicar os afetados de forma
proporcional e segura.

**Etapa F — Pós-incidente:** explicar causa, escopo, impacto, prevenção, evidência
de restauração, custo e decisões sobre retenção/backup com acesso restrito.

## 5. RPO/RTO e limites de mensuração

- **RPO realizado** = horário do incidente − ponto de dados **efetivamente recuperado e validado**.
- **RTO realizado** = horário de retomada funcional validada − horário do incidente.
- A janela de 6 horas do Neon **não equivale a meta RPO garantida**, tampouco define RTO.
- `backend/scripts/backup_evidence.py rpo-rto-scenario` calcula simulações;
  não registra tempos reais do ambiente.
- Sem metas aprovadas e ensaio isolado com cronômetro, informar RPO/RTO como
  **não definidos/não medidos**, nunca inventar números.
- Um teste de `pg_dump`/`pg_restore` com tabelas fictícias no GitHub
  não comprova que a Biblioteca institucional é recuperável.

## 6. Monitoramento e respostas

O workflow `.github/workflows/render-keepalive.yml` já executa
verificações da página institucional em horário de uso. O Ciclo 01.06 acrescenta
a validação do `/api/health` no mesmo agendamento, sem chamadas autenticadas,
sem novas tarefas recorrentes e sem qualquer acesso a dados privados.

Caso falhe, examinar o GitHub Actions e a saúde do Render. Alerta do workflow
não significa necessariamente incidente confirmado; confirmar com segundo
sinal e registrar evidências. Não alterar banco ou plano por resultado isolado.

**Indicador mínimo sugerido:** total de execuções e falhas do workflow,
disponibilidade funcional verificada por teste controlado, tempo de diagnóstico
e motivo do bloqueio de recuperação. Não interpretar como SLA homologado.

## 7. Checklist de aceite antes de mudar produção

- [ ] Responsáveis, substitutos, contato e janela de manutenção aprovados.
- [ ] Política de armazenamento externo, criptografia e retenção aprovada.
- [ ] Backup institucional real comprovado, privacidade preservada.
- [ ] Restauração real em ambiente isolado e esquema correto documentados.
- [ ] Testes de login, perfis, trilhas, conteúdo e permissões Drive aprovados.
- [ ] RPO/RTO alvos aprovados e ensaio real medido.
- [ ] Plano de rollback, comunicação e responsabilidade pelo acionamento aprovados.
- [ ] PRs revisados, CI verde e custo extra, se houver, autorizado.

**Se faltar qualquer um desses itens, a ação segura é manter a versão de
produção estável e concluir a homologação**, não promover a versão em rascunho.
