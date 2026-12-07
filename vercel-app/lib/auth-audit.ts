import "server-only";
import { createHmac } from "node:crypto";
import { databaseConfigured, dbQuery } from "./database";

/**
 * Minimal authentication audit: no password, token, cookie, IP or unverified
 * e-mail address is persisted. Failed-login identifiers are HMAC pseudonyms.
 * Logging is best-effort and never turns an otherwise valid login into a 500.
 */
export type AuthAuditEvent = "login_success" | "login_rejected" | "login_rate_limited";
export type AuthProvider = "credentials" | "google";

const lastRecorded = new Map<string, number>();
const FAILURE_COOLDOWN_MS = 60_000;
const MAX_RECENT_KEYS = 2000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function recordAuthenticationEvent(
  event: AuthAuditEvent,
  address: string | null | undefined,
  provider: AuthProvider,
): Promise<void> {
  if (!databaseConfigured || !process.env.AUTH_SECRET || typeof address !== "string") return;
  const email = address.trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return;

  const pseudonym = "auth:" + createHmac("sha256", process.env.AUTH_SECRET)
    .update("biblioteca-login-audit-v1\n")
    .update(email)
    .digest("hex").slice(0, 32);

  // Rate-limit audit writes separately from the login limiter to limit log
  // amplification; this is only a per-instance throttle, not a global limit.
  const key = event + ":" + pseudonym;
  const now = Date.now();
  if (event !== "login_success") {
    const previous = lastRecorded.get(key);
    if (previous !== undefined && now - previous < FAILURE_COOLDOWN_MS) return;
  }

  const successful = event === "login_success";
  try {
    await dbQuery(
      `INSERT INTO biblioteca_access_audit(actor_email,target_email,action,details)
       VALUES ($1,$2,$3,jsonb_build_object('provider',$4::text))`,
      [successful ? email : pseudonym, successful ? email : null, event, provider],
    );
    if (!successful) {
      lastRecorded.set(key, now);
      if (lastRecorded.size > MAX_RECENT_KEYS) {
        for (const [candidate, recordedAt] of lastRecorded) {
          if (now - recordedAt >= FAILURE_COOLDOWN_MS) lastRecorded.delete(candidate);
        }
        if (lastRecorded.size > MAX_RECENT_KEYS) {
          lastRecorded.delete(lastRecorded.keys().next().value ?? "");
        }
      }
    }
  } catch {
    // User authentication must remain available if the audit writer fails.
    // Operations still need monitoring and documented retention/incident policy.
  }
}
