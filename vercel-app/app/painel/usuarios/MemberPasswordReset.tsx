"use client";

import { useActionState } from "react";
import { createMemberPasswordReset, type MemberResetResult } from "./actions";

const initial: MemberResetResult = { message: "", resetUrl: null };

export default function MemberPasswordReset({ email }: { email: string }) {
  const [state, action, pending] = useActionState(createMemberPasswordReset.bind(null, email), initial);

  return (
    <details className="access-override-details">
      <summary>Redefinir senha</summary>
      <div className="access-override-list">
        <p>Gere um link para {email} escolher a nova senha.</p>
        <form action={action} className="admin-atm-inline">
          <button type="submit" disabled={pending}>{pending ? "Gerando link…" : "Gerar link de redefinição"}</button>
        </form>
        {!pending && state.message && <p role="status">{state.message}</p>}
        {!pending && state.resetUrl && (
          <label>
            Link de redefinição
            <input type="text" readOnly value={state.resetUrl} onFocus={(event) => event.currentTarget.select()} />
          </label>
        )}
      </div>
    </details>
  );
}
