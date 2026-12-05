import { db } from "./db";

// Verification events are kept for this many days, then auto-deleted. Keep in
// sync with the retention figure stated in the consent disclosure.
const RETENTION_DAYS = 30;

/**
 * Scheduled cleanup: deletes verification events past the retention window.
 * Runs daily — see static/__dev/scheduled-jobs.json.
 */
export async function purgeVerifications() {
  const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
  await db
    .deleteFrom("verificationEvents")
    .where("createdAt", "<", cutoff)
    .execute();
}
