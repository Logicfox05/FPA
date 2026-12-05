/**
 * Sharing counts as active only while the member's switch is on AND any
 * time-boxed session ("watch me home") has not expired. Centralised so the
 * dashboard, the report endpoint and exports all agree on one rule.
 */
export function isSharingActive(
  membership: { sharingEnabled: boolean; sharingUntil: Date | null },
  now: Date = new Date(),
): boolean {
  if (!membership.sharingEnabled) return false;
  if (membership.sharingUntil && membership.sharingUntil <= now) return false;
  return true;
}
