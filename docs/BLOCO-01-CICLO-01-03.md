# Biblioteca Atemporal — Bloco 01 / Ciclo 01.03

**Data:** 07/12/2026 · **Itens na ordem 21–30 do Bloco 01.** Este ciclo complementa o PR #24 (que complementa #23 e #22). Não foi mesclado nem publicado no Render.

## Identificação exata do backlog

| ID | Proposta | Evidência deste ciclo | Status de aceite |
|---|---|---|---|
| ATM-129 | Teste recorrente do acesso por trilha e módulo | Guardas por trilha e overrides SQL já testados em #24; lacuna por módulo detalhada | Parcial; autorização por módulo indisponível |
| ATM-133 | Política de desativação imediata | Trava de último administrador, transação, invalidar convites/senhas e independência do e-mail | Documentação em branch; revisão institucional pendente |
| ATM-134 | Implementação da desativação imediata | `setAccountActive` em `app/painel/usuarios/actions.ts` | Alteração real no branch; sem deploy |
| ATM-135 | Testes de desativação | `scripts/http-admin-actions.mjs` com sessão anterior e outbox indisponível | CI a verificar; teste Neon real pendente |
| ATM-136 | Política de mudança de perfil | Controle de autor/assunto, trava de último admin, idempotência e auditoria | Documentação em branch; revisão institucional pendente |
| ATM-137 | Implementação de mudança de perfil | `changeAccountRole` e aplicação imediata pela sessão existente | Alteração real no branch; sem deploy |
| ATM-138 | Testes de mudança de perfil | Formulário real Server Action e banco fictício; curador sem acesso administrativo | CI a verificar; usuários reais não testados |
| ATM-142 | Distinção curador/administrador | Matriz RBAC em `lib/permissions.ts` e critérios abaixo | Existente; formalização por escrito |
| ATM-143 | Implementação da separação de papéis | `requireAdmin`/capacidade `users:manage` no servidor; interface condicionada | Existente, não contado como implementação nova |
| ATM-144 | Testes da distinção | Formulário não disponível a curador, teste de acesso e autorização do admin no mesmo servidor | CI a verificar; homologação institucional pendente |

## Regras de negócio e segurança

1. **Somente administradores podem modificar outras contas.** O servidor valida a sessão e a capacidade `users:manage`, independentemente da página ou do botão. Não permitir modificar o próprio status nem o próprio perfil pelo painel.
2. **Desativação imediata:** em uma transação, serializar as alterações de administradores, confirmar a conta, atualizar o campo `active`, invalidar convites e tokens pendentes e gravar o evento `account_deactivated`. O callback JWT deve bloquear qualquer sessão já emitida na próxima requisição.
3. **Último administrador:** impedir desativação ou rebaixamento da última conta ativa com perfil de administrador no banco. A trava é serializada via `pg_advisory_xact_lock` **nas duas ações administrativas implementadas**. Operações SQL diretas fora dessas ações não são cobertas por essa trava.
4. **Mudança de papel:** administrar apenas papéis permitidos (`administrador`, `curador`, `experiencialista`), registrar `role_changed` sem dados sensíveis e aplicar as capacidades na próxima requisição autenticada. Alterações repetidas não devem gerar registros duplicados.
5. **E-mail desacoplado:** a atualização de segurança e sua trilha de auditoria são confirmadas *antes* de inserir a notificação cifrada na outbox. Se a fila de e-mail falhar, a desativação **não deve ser revertida**. A notificação fica pendente/requer acompanhamento operacional, e a falha só pode registrar a categoria do erro sem nomes, e-mails, tokens ou SQL.
6. **Segregação:** curador pode consultar rascunhos e trilhas, mas não administrar usuários, e-mails nem indicadores. Exceções por recurso não promovem a curador ou administrador.

## Homologação do ciclo

- Banco **PostgreSQL 16 descartável** e contas `@example.test`.
- Usar o painel real `/painel/usuarios` com `Server Actions` para atualizar perfil e desativar conta.
- Exigir trilha de auditoria, alteração visível via HTTP e bloqueio de JWT antigo.
- Renomear temporariamente somente a tabela de fila da **base fictícia** para comprovar que a indisponibilidade do e-mail não reverte a operação.
- Manter a verificação de senhas, recovery, trilhas, RBAC e build.
- Confirmar que nenhuma notificação é enviada para caixas reais; a CI usa `BIBLIOTECA_EMAIL_ENABLED=false`.

## Restrições conhecidas

- A prova do último administrador em CI valida os controles disponíveis e o cenário de uma única conta; não simula uma disputa de duas transações entre administradores concorrentes.
- **Permissões granulares por módulo interno permanecem pendentes:** a tabela de overrides atual admite trilhas, não módulos; mudança de esquema requer backup e restauração real do Neon em banco isolado.
- A notificação pode ficar pendente quando a fila falhar: operações devem examinar as falhas por categoria, recuperar a fila e informar interessados pelos canais institucionais autorizados.
- A base de dados de produção, a publicação no Render, o provedor Gmail e as contas reais permanecem intocados.

**Critério de conclusão:** aprovação da CI, revisão humana das regras, homologação segura em ambiente isolado, e aprovação para publicar depois de backup real comprovado.
