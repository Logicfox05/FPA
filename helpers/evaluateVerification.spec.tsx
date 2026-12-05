import { evaluateVerification } from "./evaluateVerification";

const BASE = { gps: { latitude: 28.5583, longitude: 77.2064 } };
const THRESHOLDS = { ipMaxKm: 50, declaredMaxKm: 1 };

describe("evaluateVerification", () => {
  it("does not flag when GPS and IP are close", () => {
    const res = evaluateVerification({
      ...BASE,
      declared: null,
      ip: { latitude: 28.56, longitude: 77.21 },
      ...THRESHOLDS,
    });
    expect(res.flagged).toBe(false);
    expect(res.reasons).toEqual([]);
    expect(res.ipAvailable).toBe(true);
  });

  it("flags when GPS is far from the IP location", () => {
    const res = evaluateVerification({
      ...BASE,
      declared: null,
      // Mumbai vs Delhi ~1150 km
      ip: { latitude: 19.076, longitude: 72.8777 },
      ...THRESHOLDS,
    });
    expect(res.flagged).toBe(true);
    expect(res.reasons).toContain("ip_mismatch");
    expect(res.ipDistanceKm).not.toBeNull();
    expect(res.ipDistanceKm! > 50).toBe(true);
  });

  it("flags when the declared location is far from GPS", () => {
    const res = evaluateVerification({
      ...BASE,
      declared: { latitude: 28.7041, longitude: 77.1025 }, // ~18 km away
      ip: { latitude: 28.56, longitude: 77.21 },
      ...THRESHOLDS,
    });
    expect(res.flagged).toBe(true);
    expect(res.reasons).toContain("declared_mismatch");
  });

  it("is unverifiable (not flagged) when IP data is missing", () => {
    const res = evaluateVerification({
      ...BASE,
      declared: null,
      ip: null,
      ...THRESHOLDS,
    });
    expect(res.flagged).toBe(false);
    expect(res.ipAvailable).toBe(false);
    expect(res.ipDistanceKm).toBeNull();
    expect(res.reasons).toEqual([]);
  });

  it("can flag both signals at once", () => {
    const res = evaluateVerification({
      ...BASE,
      declared: { latitude: 28.7041, longitude: 77.1025 },
      ip: { latitude: 19.076, longitude: 72.8777 },
      ...THRESHOLDS,
    });
    expect(res.reasons).toContain("ip_mismatch");
    expect(res.reasons).toContain("declared_mismatch");
  });
});
