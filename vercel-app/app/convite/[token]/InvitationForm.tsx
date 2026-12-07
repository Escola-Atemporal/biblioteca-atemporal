"use client";

import { useActionState } from "react";
import { activateInvitation } from "./actions";

const initial = { ok: false, message: "" };

export default function InvitationForm({ token, email }: { token: string; email: string }) {
  const [state, action, pending] = useActionState(activateInvitation, initial);
  return (
    <form action={action} className="admin-atm-activation-form">
      <input type="hidden" name="token" value={token} />
      <label>
        E-mail convidado
        <input type="email" value={email} readOnly aria-readonly="true" />
      </label>
      <label>
        Defina sua senha
        <input name="password" type="password" placeholder="Pelo menos 15 caracteres" minLength={15} maxLength={256} autoComplete="new-password" required />
      </label>
      <label>
        Confirme sua senha
        <input name="confirmation" type="password" placeholder="Repita a senha" minLength={15} maxLength={256} autoComplete="new-password" required />
      </label>
      <p>Escolha uma frase longa, com 15 a 256 caracteres. Espaços são permitidos; não exigimos combinações de símbolos.</p>
      {state.message && <p className="admin-atm-activation-error" role="alert">{state.message}</p>}
      <button className="admin-atm-primary" type="submit" disabled={pending}>{pending ? "Ativando..." : "Ativar meu acesso"} <span aria-hidden="true">↗</span></button>
    </form>
  );
}
