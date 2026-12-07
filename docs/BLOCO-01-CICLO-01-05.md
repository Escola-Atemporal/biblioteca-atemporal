# Biblioteca Atemporal | Bloco 01, Ciclo 01.05 — continuidade e evidência dos backups

**Data:** 07/12/2026. **Itens exatos do backlog:** ATM-218 a ATM-227.
Este ciclo é baseado no PR #26 e não altera bancos, planos pagos, contas, Cloud Storage nem serviços em produção.

## Inventário observado (somente leitura)

O Neon `biblioteca-atemporal` tem, na consulta mais recente:
- Branch principal `main` com `protected=false`;
- `history_retention_seconds=21600` (janela **6 horas**);
- zero snapshots retornados pela API de snapshots;
- PostgreSQL 16.

O fornecedor oferece recuperação instantânea de seis horas no plano Free.
**Isso não prova inexistência de backups externos; tampouco prova que exista backup durável independente.
Não confundir esse histórico limitado com cumprimento de RPO/RTO nem com retenção aprovada.**
Fontes:
- https://neon.com/faqs
- https://neon.com/storage

## O que este ciclo entrega de verdade

- `backend/scripts/backup_evidence.py`: ferramenta **offline**, sem conexão com bancos, armazenamento externo, credenciais, cron, exclusões ou envio de arquivos.
- `manifest`: arquivo privado de metadados com SHA-256, tamanho, timestamp informado, classe da evidência e sinal de `legal_hold`. O manifesto **não contém o caminho do dump nem os dados do banco**. Ele não possui assinatura digital: é evidência de igualdade de bytes com o manifesto fornecido, não autenticação independente da origem.
- `verify`: recusa checksum ou tamanho diferente, arquivo vazio, links simbólicos, manifesto malformado e cópia acima do limite de idade definido.
- `retention-preview`: exige JSON com `status=approved`, prazo em dias (1 a 3650) e revisor identificado; retorna somente contagens de `retain`, `expired_candidate` e `legal_hold`, com `files_deleted=0`. **Não existe comando para eliminar arquivos.**
- `rpo-rto-scenario`: calcula um cenário artificial a partir de horários fornecidos e metas hipotéticas, sinalizado explicitamente como `scenario-only-not-measured-production`.
- `backend/tests/test_backup_evidence.py`: testes unitários de corrupção com tamanho igual, links simbólicos, timestamps, política rascunho, retenção legal e parâmetros inválidos.
- `backend/scripts/verify_disposable_restore.sh`: antes do ensaio de restauração, cria/verifica manifesto; simula copiar dados fictícios para uma **segunda pasta no mesmo runner**, verifica a cópia, adulteração proposital e rejeição da cópia alterada. O teste existente continua validando TOC, contagens e hashes de registros após `pg_restore`.

### O que NÃO foi feito

Nenhum `pg_dump` do Neon, arquivo com registros reais, snapshot, bucket, conta de armazenamento, integração com Drive, transferência externa, nova cobrança, agendamento real, política de retenção aprovada, deleção de backups ou ensaio de recuperação institucional.
A **cópia em outra pasta do mesmo runner não equivale a backup fora da infraestrutura primária** e os testes de CI não demonstram que o Neon pode ser restaurado.

## Rastreabilidade por ID

| ID | Iniciativa oficial | Evidência de engenharia | Situação honesta |
| --- | --- | --- | --- |
| ATM-218 | 08.03 retenção documentada — implementação | `retention-preview` sem exclusão e template de política não executável | **Parcial** — nenhuma retenção real configurada |
| ATM-219 | 08.03 retenção documentada — validação | Teste de rejeição de política não aprovada, legal hold e preview | **Parcial**, política real não aprovada |
| ATM-220 | 08.04 cópia fora do ambiente primário — especificação | Critérios operacionais abaixo e inventário de dependências | **Especificação parcial** e risco identificado |
| ATM-221 | 08.04 cópia fora do ambiente primário — implementação | Somente simulação em pasta distinta no mesmo runner de CI | **Não implementada** — falta destino privado aprovado |
| ATM-222 | 08.04 cópia fora do ambiente primário — validação contínua | CI verifica cópia local de arquivo de dados sintéticos | **Parcial**, sem validação de transferência externa |
| ATM-223 | 08.05 integridade de backups — especificação | Critérios de checksum, manifeste, TOC e dados abaixo | **Parcial**, aceite institucional pendente |
| ATM-224 | 08.05 integridade de backups — implementação | SHA-256 e verificação byte a byte dos arquivos sintéticos | **Parcial em branch**, não opera backups reais |
| ATM-225 | 08.05 integridade de backups — validação contínua | Testes de adulteração, conteúdo restaurado e digest na CI | **Testes sintéticos**; teste Neon pendente |
| ATM-226 | 08.06 objetivos RPO/RTO — especificação | Fórmulas, cenários e campos de decisão definidos abaixo | **Proposta de metas**, valores não aprovados |
| ATM-227 | 08.06 objetivos RPO/RTO — implementação | Calculadora de cenários, identificada como simulação | **Parcial**, nenhuma medição de recuperação real |

## Política de cópias externas — pontos de decisão

Antes de executar uma exportação externa com **dados pessoais reais**, obter decisão da direção e do responsável de proteção de dados sobre:

1. **Destino**: armazenamento restrito **fora do domínio primário de falha**; proprietário/conta institucional; região; prazo; controle de acesso; recuperação de conta e desligamento de colaboradores.
2. **Criptografia**: proteção em trânsito e repouso, custódia e rotação de chaves, acesso mínimo, política de download/exportação.
3. **Custo**: franquias, volume esperado, taxa de saída, retenção e testes, com aprovação prévia. Nada foi contratado aqui.
4. **Frequência e retenção**: dono, agendamento, múltiplas gerações, legal hold, descarte autorizado, trilha de auditoria, alerta sobre falhas e periodicidade do ensaio de restauração.
5. **Consistência**: considerar arquivos do Google Drive e eventuais bancos externos separadamente; não assumir que `pg_dump` inclui conteúdo de Drive.
6. **Restauro isolado**: testar antes de depender do backup; nunca sobrescrever a branch `main` na primeira tentativa e nunca deixar dumps em pastas públicas.

Template pendente: `docs/BACKUP-POLITICA-RASCUNHO.json`. Todos os campos essenciais permanecem `null` até decisão da Escola.

## Como aferir RPO e RTO de verdade

**RPO** (minutos) = `momento do incidente - ponto de recuperação efetivamente validado`.
**RTO** (minutos) = `restabelecimento confirmado do serviço - início do incidente`.

A ferramenta aceita esses horários **como simulação** para ajudar na discussão e nunca informa que o tempo de recuperação real foi medido. A verificação real exige ensaio isolado com horário de início e fim, ponto restaurado, testes funcionais e aprovação registrada. O número de 6 horas da janela Neon **não é um RPO garantido** e não fixa um RTO.

## Comandos seguros para operadores (somente arquivo previamente existente)

```bash
python backend/scripts/backup_evidence.py manifest \
  --archive /caminho/privado/dados-ficticios.dump \
  --out /caminho/privado/dados-ficticios.manifest.json
python backend/scripts/backup_evidence.py verify \
  --archive /caminho/privado/dados-ficticios.dump \
  --manifest /caminho/privado/dados-ficticios.manifest.json
python backend/scripts/backup_evidence.py retention-preview \
  --directory /caminho/privado/dos-manifestos \
  --policy /caminho/privado/politica-aprovada.json
```

Não incluir credenciais, nomes de pacientes/participantes ou caminhos privados nos logs públicos.
**Não usar o manifesto como prova de que o banco foi restaurado com sucesso.**

## Go/no-go do lote

**Go para integração técnica:** testes de integridade e retenção sem exclusão aprovados na CI + revisão dos manifestos.
**No-go para backup real ou deploy:** destino privado e política ainda não aprovados, sem segredos/armazenamento validados e sem teste isolado de restauração com banco institucional.

Status: **branch e PR em rascunho; nenhuma modificação em produção.**
