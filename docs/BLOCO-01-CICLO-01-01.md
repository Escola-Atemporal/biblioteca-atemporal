# Bloco 01 / Ciclo 01.01 — Senhas, recuperação e sessões

Data de controle: 07/12/2026. Este ciclo corresponde aos **10 itens reais**
do backlog de 900 melhorias (primeiras dez posições da aba `Bloco 01`).
A origem da rastreabilidade é `Biblioteca_Atemporal_Plano_900_Melhorias_9_Blocos_de_100.xlsx`.

| ID | Tema | Evidência deste ciclo | Situação técnica |
| --- | --- | --- | --- |
| ATM-091 | Política de senhas fortes: especificação | Seção Política deste documento; NIST SP 800-63B-4 | Critérios documentados; aceite institucional pendente |
| ATM-092 | Política de senhas fortes: implementação | `lib/password-policy.ts`, fluxos de convite/reset e CLI | Implementação em branch; produção pendente |
| ATM-093 | Política de senhas fortes: validação | `scripts/test-password-policy.mjs`, `test-password-integration.mjs`, CI | Validar no PR |
| ATM-100 | Redefinição com token único: especificação | Doc técnico anterior + teste Server Action real | Evidência anterior, sem Gmail real |
| ATM-101 | Redefinição com token único: implementação | `app/redefinir-senha/[token]` | Implementada no PR de integração, sem deploy |
| ATM-102 | Redefinição com token único: validação | `http-reset-flow.mjs` + rejeição de senhas fracas | Confirmar CI deste ciclo |
| ATM-106 | Revogação de sessões: especificação | `auth.ts` e documentação de risco | Evidência anterior, revisão final pendente |
| ATM-107 | Revogação de sessões: implementação | Callback JWT consulta `active` e `password_changed_at` | Implementada no PR de integração, sem deploy |
| ATM-108 | Revogação de sessões: validação | `http-persistent-access.mjs` | Evidência anterior, sem teste em produção |
| ATM-118 | Auditoria de autenticação: especificação | Seção Auditoria deste documento | Especificação inicial; implementação pendente |

## Política para criação e redefinição de senhas

- Novas senhas de autenticação apenas por senha: **15 a 256 pontos de código Unicode**.
- Aceitar espaços, Unicode e frases extensas. Não exigir dígitos, símbolos,
  letras maiúsculas ou trocas periódicas arbitrárias.
- Normalizar novas senhas em NFC antes de criar seu hash; preservar a
  verificação de hashes existentes sem obrigar a redefinição imediata.
- Rejeitar valores da pequena lista contextual/comum mantida no código.
  **Esta lista é inicial e insuficiente para alegar conformidade integral ao NIST.**
  Antes de produção deve-se revisar e integrar uma fonte atualizada de
  credenciais comprometidas (preferencialmente com abordagem que não exponha
  senhas a terceiros), bem como o processo de atualização e teste da lista.
- Verificar o segredo inteiro com scrypt + salt; nunca registrar o valor da senha,
  token de recuperação ou hashes de credenciais em logs públicos.
- Tokens de redefinição continuam com 60 minutos e uso único; senha fraca não
  deve consumir o token. A conclusão bem-sucedida revoga sessões antigas.
- O processo de login deve continuar aceitando hashes criados anteriormente
  sem aplicar a nova regra mínima retroativamente. A mudança exige QA de
  passphrase Unicode e verificação de autenticadores existentes.

**Referência pública:** https://pages.nist.gov/800-63-4/sp800-63b.html
(seção 3.1.1.2, revisão de julho de 2025).

## Especificação inicial de auditoria da autenticação (ATM-118)

**Eventos propostos** (não confundir com eventos já implantados):
`login_success`, `login_rejected`, `login_rate_limited`, `password_reset_requested`,
`password_changed`, `account_deactivated`, `invitation_accepted`.

**Dados mínimos e acesso:** categoria do evento, instante UTC, resultado,
identificador interno pseudonimizado quando possível, origem de subsistema e
identificador de correlação de requisição. O painel de auditoria deve ser
restrito a administradores autorizados. Não incluir senha, token, hash da
senha, link de redefinição nem cabeçalho Authorization.

**Privacidade e governança:** definir finalidade, base legal, retenção e
permissões do log com a Escola antes de armazenar dados pessoais adicionais.
O registro `password_changed` e alguns eventos administrativos já existem;
auditoria completa de login e alertas ainda **não foi implementada**.

**Risco existente:** limite de tentativas utiliza memória de processo, não
controle distribuído entre instâncias; precisa de revisão antes de escalar
tráfego ou declarar proteção completa contra força bruta.

## Gate para considerar ciclo concluído

1. Testes unitários da política e contratos de UI/CLI aprovados.
2. Build Next.js, fluxos de reset e permissões existentes aprovados.
3. Reprovar senha fraca **sem gastar o token de recuperação**.
4. Confirmar que login com hash antigo e revogação de JWT não regrediram.
5. Revisar PR, registrar o commit dos testes e homologar em navegador.
6. Verificar disponibilidade de backup/restauração real antes de produção.
7. Obter revisão institucional para política, blocklist e regras de auditoria.

**Este documento não autoriza merge, deploy, alteração de banco real, envio de
e-mail a participantes ou compra de serviços.**
