# Ensaio de restauração descartável — Biblioteca Atemporal

Este teste de CI **não é** um backup do banco Neon da Escola e **não** prova o RPO/RTO de produção.

O GitHub Actions sobe PostgreSQL 16 descartável, aplica as migrações existentes em `backend/tests/test_database.py`, popula dados exclusivamente fictícios e executa `backend/scripts/verify_disposable_restore.sh` para verificar:

1. Exportação `pg_dump` em formato customizado.
2. Criação de outro banco isolado dentro do mesmo serviço temporário.
3. Importação com `pg_restore --exit-on-error`.
4. Comparação de contagens das tabelas de teste.
5. Recusa imediata de qualquer `TEST_DATABASE_URL` diferente da URL exata do CI.

Nenhuma credencial de produção é usada. A URL autorizada aponta exclusivamente para `localhost:5432/biblioteca_ci`, com usuário e senha fictícios.

## Limites da evidência

- Não consulta nem restaura o Neon.
- Não verifica snapshots, PITR ou retenção real.
- Não abrange anexos do Drive ou armazenamento externo.
- Não garante equivalência de desempenho entre ambientes.

Para liberar mudanças de banco em produção ainda é necessário inventariar backups reais e testar uma restauração em um ambiente isolado, mediante autorização do responsável e validação de eventuais custos.
