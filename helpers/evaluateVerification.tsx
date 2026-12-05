import { haversineKm, type GeoPoint } from "./haversineKm";

export type VerificationInput = {
  gps: GeoPoint;
  declared: GeoPoint | null;
  ip: GeoPoint | null;
  ipMaxKm: number;
  declaredMaxKm: number;
};

export type VerificationResult = {
  flagged: boolean;
  reasons: string[];
  ipDistanceKm: number | null;
  declaredDistanceKm: number | null;
  ipAvailable: boolean;
};

/**
 * Pure risk-signal evaluation — NOT proof. Compares the device GPS against the
 * network (IP) location and any user-declared location, and flags a mismatch
 * when either distance exceeds its threshold. A missing IP signal is recorded
 * as "unverifiable" (ipAvailable=false), never as a pass or a fail.
 */
export function evaluateVerification(
  input: VerificationInput,
): VerificationResult {
  const reasons: string[] = [];

  const ipDistanceKm = input.ip ? haversineKm(input.gps, input.ip) : null;
  const declaredDistanceKm = input.declared
    ? haversineKm(input.gps, input.declared)
    : null;

  if (ipDistanceKm !== null && ipDistanceKm > input.ipMaxKm) {
    reasons.push("ip_mismatch");
  }
  if (
    declaredDistanceKm !== null &&
    declaredDistanceKm > input.declaredMaxKm
  ) {
    reasons.push("declared_mismatch");
  }

  return {
    flagged: reasons.length > 0,
    reasons,
    ipDistanceKm,
    declaredDistanceKm,
    ipAvailable: input.ip !== null,
  };
}
