export type SheetVerificationPayload = {
  email: string;
  displayName: string;
  flagged: boolean;
  flagReason: string | null;
  geocodedAddress: string;
  ipLocation: string;
  ipDistanceKm: number | null;
  declaredDistanceKm: number | null;
  createdAt: Date;
};

/**
 * Mirrors a verification event into the family's Google Sheet ("Verifications"
 * tab). Silent no-op until the webhook is configured; never throws so a sheet
 * problem can't break verification.
 */
export async function sendVerificationToSheet(
  payload: SheetVerificationPayload,
): Promise<void> {
  const env = process.env as Record<string, string | undefined>;
  const url = env.SHEETS_WEBHOOK_URL;
  const secret = env.SHEETS_WEBHOOK_SECRET;
  if (!url || !secret) return;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "verification",
        secret,
        email: payload.email,
        name: payload.displayName,
        flagged: payload.flagged,
        reason: payload.flagReason,
        address: payload.geocodedAddress,
        ipLocation: payload.ipLocation,
        ipDistanceKm: payload.ipDistanceKm,
        declaredDistanceKm: payload.declaredDistanceKm,
        timestamp: payload.createdAt.toISOString(),
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error("Verification sheet webhook non-OK:", res.status, body.slice(0, 300));
    }
  } catch (error) {
    console.error("Verification sheet webhook error:", error);
  }
}
