# Biblioteca Atemporal — pré-publicação e reversão controlada dos dois serviços

**Ciclo 01.07 · 07/12/2026 · RASCUNHO PARA REVISÃO.** Este documento
não executa comandos e não autoriza merge, deploy ou mudanças no Neon.

## 1. Componentes e distinção obrigatória

| Componente | Serviço Render observado | Finalidade |
| --- | --- | --- |
| Frontend | `srv-dc83j3nlk1mc738c9nn0` | Site Next.js e autenticação da Biblioteca |
| API | `srv-dc83j9bm8hqs73e36o50` | Backend FastAPI, health/readiness, acervo administrativo |
| Banco | Neon `biblioteca-atemporal` | Dados institucionais; **não é revertido automaticamente** junto com código |
| Arquivos | Google Drive | Permissões e histórico próprios, não restaurados por rollback do código |

**Rollback de aplicação não equivale a restauração do banco.** A compatibilidade de
migrações de esquema deve ser revisada antes de restaurar qualquer versão do
frontend/API. Não executar reversão em cascata dos serviços sem identificar
qual deles causou a falha.

## 2. Disponibilidade e prontidão

- `GET /health` no FastAPI: prova somente que o processo responde, inclusive
  quando o acesso administrativo está desabilitado.
- `GET /ready` no FastAPI: quando a API administrativa está habilitada e a
  configuração está presente, valida `SELECT 1` em PostgreSQL. Devolve
  `200 {"service":"biblioteca-admin","status":"ready"}` ou `503
  {"detail":"Service not ready"}` sem detalhes de conexão. Resposta é
  `Cache-Control: no-store`.
- O readiness é uma **verificação técnica** de aplicação e conexão; não comprova
  que usuários conseguem entrar, que as trilhas foram restauradas, que arquivos
  Drive estão acessíveis nem que o Neon possui backup independente.
- O monitoramento automático de `/ready` só poderá ser ativado depois de
  verificar que a API deve estar habilitada e possui credenciais reais corretas.
  Configurar `healthCheckPath=/ready` no Render sem isso pode derrubar ou
  bloquear uma implantação anteriormente estável. **Nenhuma configuração
  Render foi alterada neste ciclo.**

## 3. Critérios antes de publicar

1. Revisão de código e correspondência do commit exato da PR com todos os
   pipelines relevantes da CI (backend, frontend e catálogo quando modificado).
   Um workflow disparado só para determinada pasta **não valida outros escopos**.
2. Testes de autenticação, perfil de administrador/curador/membro, convites,
   recuperação de senha e permissões por trilha com dados de teste controlados.
3. Inspeção visual em desktop e celular, sem alterações arbitrárias de marca.
4. Teste da fila Gmail em caixa autorizada e distinção de erro de envio versus
   conclusão de uma ação administrativa.
5. Backup independente do banco real **com integridade comprovada** e ensaio de
   restauração em ambiente isolado: não confundir com PG16 efêmero da CI.
6. Metas RPO/RTO deliberadas e medidas, retenção, custo e destino aprovados
   pela Escola. A janela Neon Free de **6 horas** não é garantia de RPO.
7. Conexão e configuração da API e do frontend, versões de Node/Python,
   variáveis de ambiente protegidas e compatibilidade com esquema existente.
8. Identificação de responsável principal e substituto, janela de manutenção,
   comunicação e plano de rollback por serviço.
9. Aprovação formal da direção responsável **fora da CI**. Sinal verde em
   GitHub Actions não autoriza por si só publicação.

## 4. Pré-check offline — nunca executa deploy

O script `backend/scripts/release_preflight.py` recebe um JSON estritamente
controlado com os dois serviços, hashes anteriores e flags de evidência.
Exemplo com **SHAs artificiais**, e todos os controles negados:

```bash
python backend/scripts/release_preflight.py \
  --checklist docs/RELEASE-CHECKLIST-SINTETICO.json --expect-blocked
```

O retorno contém `result=blocked`, `production_release_authorized=false`,
`deploy_executed=false`, `rollback_executed=false` e os controles pendentes.
Mesmo em um JSON no qual alguém marque tudo como verdadeiro, o único
resultado é `human_review_required` e **nunca** autorização de produção.
Uma afirmação em JSON não substitui evidência nem assinatura institucional.

A CI executa o exemplo sintético com `--expect-blocked`. Isso testa o
comportamento da ferramenta, **não implementa branch protection nem um gate
autoritativo de aprovação em GitHub ou Render**.

## 5. Roteiro humano de reversão (somente após autorização)

### Preparação (ambos os serviços)

- Verificar no painel Render o ID correto, deployment atualmente ativo,
  commit do deployment anterior conhecido como funcional e horário em UTC.
  Evitar reutilizar o mesmo hash para atual/rollback ou inferir último
  estável apenas pelo título de uma branch.
- Inspecionar motivos de falha usando logs não sensíveis. Registrar janela
  e responsável. Não extrair variáveis secretas para relatórios.
- Confirmar que **nenhuma migração de banco irreversível** foi feita.
  Em presença de alteração incompatível de esquema, encaminhar a decisão para
  plano de recuperação do banco, sem executar rollback cego.
- Identificar se o incidente é somente frontend, somente API, ambos ou dados.
  Não reverter o serviço que continua saudável sem necessidade.

### Reversão isolada do frontend

1. Coordenador autoriza reversão específica do serviço
   `srv-dc83j3nlk1mc738c9nn0` no painel Render, com versão anterior
   explicitamente identificada e revisão de compatibilidade.
2. Operador autorizado utiliza mecanismo oficial Render, confere o deployment
   e verifica URL pública, `/api/health`, fluxo de login e acesso às trilhas
   usando conta de teste. Não assumir saúde do Neon apenas pelo HTTP 200.
3. Se falhar, interromper mudanças, preservar evidências e seguir
   contingência `docs/MANUAL-CONTINGENCIA-BIBLIOTECA.md`.

### Reversão isolada da API

1. Coordenador autoriza reversão do serviço
   `srv-dc83j9bm8hqs73e36o50`, com versão anterior e esquema compatíveis.
2. Validar `/health` e `/ready` segundo a configuração real. Se o acesso
   administrativo estiver intencionalmente desabilitado, `/ready=503`
   **não prova falha isolada do Render**.
3. Confirmar operações de leitura com identidade e dados de homologação
   autorizados, sem imprimir informações de alunos no relatório.
4. Reverter apenas o componente necessário; preservar logs e motivos.

### Após o retorno

- Conferir separadamente frontend, API, autenticação, permissões, e-mail, banco
  e recursos Drive. Medir intervalo de interrupção efetivo; não inventar SLA.
- Registrar decisão, commits e evidências com acesso restrito. Se houve suspeita
  de perda de dados, executar o plano de recuperação do banco **separadamente**
  com backup e restauração isolada autorizados.
- Comunicar a retomada e abrir revisão de causa raiz e medidas preventivas.

## 6. Validação de continuidade e limitações

Este ciclo testa em CI: casos `/ready` habilitado, desabilitado e falha do
banco (respostas genéricas e não cacheáveis), schema do checklist de release,
inclusão obrigatória dos dois serviços, flags booleanas, veto de publicação sem
backup/restore reais, negação de IDs trocados e rejeição de esquema abusivo.

**Não testado:** rollback real Render, compatibilidade de uma migração futura,
restauração real Neon, entrega Gmail real, acesso de aluno em produção ou
bloqueio de merge pelo GitHub Branch Protection.

**Critério de saída:** proprietário/revisor aprovou o plano, demonstração
de recuperação em ambiente isolado, CI aprovada, gates de release protegidos
na plataforma de CI/CD e teste funcional de ambos os serviços em homologação.
