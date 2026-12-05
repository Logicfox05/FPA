/**
 * The consent disclosure shown before any location verification. Bump `version`
 * whenever the wording materially changes so the app can ask for fresh consent.
 */
export const verificationDisclosure = {
  version: "1",
  title: "Location verification — what you're agreeing to",
  bullets: [
    "What we read: your device GPS location (with your permission) and your approximate location from your internet (IP) address, at the moment you tap Verify.",
    "Why: to check your real location against where you say you are, as a safety signal. It is a risk signal, not proof — it can be wrong, and rooted or modified devices can bypass it.",
    "Who sees it: only you, inside the app. Results are also written to your family's own Google Sheet, which the sheet's owner can see.",
    "What we keep: the verification result (locations, distances, any flag, the time). Your raw IP address is NOT stored — only the approximate city it maps to.",
    "How long: verification records are auto-deleted after the retention period (30 days by default). You can export or delete your own history any time.",
    "Your choice: this is optional. You can withdraw consent at any time, which stops new verifications.",
  ],
};
