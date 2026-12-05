import { db } from "./db";
import type { Selectable } from "kysely";
import type { VerificationConsents } from "./schema";

/**
 * The user's current, un-withdrawn verification consent, or null. Shared by the
 * verify endpoint (which refuses without it) and the consent status endpoint.
 */
export async function getActiveVerificationConsent(
  userId: number,
): Promise<Selectable<VerificationConsents> | null> {
  const row = await db
    .selectFrom("verificationConsents")
    .selectAll()
    .where("userId", "=", userId)
    .where("withdrawnAt", "is", null)
    .orderBy("grantedAt", "desc")
    .limit(1)
    .executeTakeFirst();
  return row ?? null;
}
