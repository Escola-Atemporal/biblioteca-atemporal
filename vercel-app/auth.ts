import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { roleForEmailAsync } from "./lib/access";
import { autenticarComSenha, senhaConfigurada } from "./lib/password-login";
import { dbQuery, databaseConfigured } from "./lib/database";
import { recordAuthenticationEvent } from "./lib/auth-audit";

const oauthReady = Boolean(
  process.env.AUTH_SECRET && process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
);
export const passwordReady = senhaConfigurada();
export const googleReady = oauthReady;
export const authConfigured = Boolean(process.env.AUTH_SECRET && (oauthReady || passwordReady));

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  providers: [
    ...(oauthReady ? [Google] : []),
    ...(passwordReady ? [
      Credentials({
        name: "E-mail e senha",
        credentials: {
          email: { label: "E-mail", type: "email" },
          password: { label: "Senha", type: "password" },
        },
        async authorize(credentials) {
          return autenticarComSenha(credentials?.email, credentials?.password);
        },
      }),
    ] : []),
  ],
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  callbacks: {
    async jwt({ token, user }) {
      // Record millisecond issuance to invalidate even same-second password resets.
      // Token is encrypted by Auth.js; never expose this internal property in session().
      if (user) token.authenticatedAtMs = Date.now();
      const email = typeof user?.email === "string" ? user.email.trim().toLowerCase()
        : typeof token.email === "string" ? token.email.trim().toLowerCase() : "";
      if (!email) return null;
      if (!databaseConfigured) return token; // Bootstrap-only local login.

      try {
        const [account] = await dbQuery<{
          active: boolean; password_changed_at: Date | string | null;
        }>(
          "SELECT active,password_changed_at FROM biblioteca_access_accounts WHERE email=$1 LIMIT 1",
          [email],
        );
        if (account) {
          if (!account.active) return null;
          if (account.password_changed_at) {
            const changedAt = new Date(account.password_changed_at).getTime();
            const issuedAt = typeof token.authenticatedAtMs === "number"
              ? token.authenticatedAtMs
              : typeof token.iat === "number" ? token.iat * 1000 : 0;
            if (!Number.isFinite(changedAt) || issuedAt <= changedAt) return null;
          }
        }
      } catch {
        // A database outage must not resurrect a previously revoked session.
        return null;
      }
      return token;
    },
    async signIn({ user, account, profile }) {
      const role = await roleForEmailAsync(user.email);
      const provider = account?.provider;
      const accepted = Boolean(role) && (
        provider === "credentials" ? passwordReady :
        provider === "google" ? profile?.email_verified === true : false
      );
      if (accepted && (provider === "credentials" || provider === "google")) {
        await recordAuthenticationEvent("login_success", user.email, provider);
      } else if (!accepted && provider === "google") {
        // Never persist unknown/unverified e-mail addresses in plain text.
        await recordAuthenticationEvent("login_rejected", user.email, "google");
      }
      return accepted;
    },
    async session({ session }) {
      // /painel and /api/private/status recheck roleForEmail for every request.
      return session;
    },
  },
  pages: { signIn: "/entrar", error: "/entrar" },
  trustHost: true,
});
