import { useEffect, useRef, useState, useCallback } from "react";
import { useReportLocation } from "./useReportLocation";
import { getDevicePosition } from "./getDevicePosition";

export type SharingStatus = "off" | "starting" | "active" | "error";

// At or below this battery level, a report is tagged `low_battery` so the family
// can tell "this is roughly where they were as the phone was dying".
const CRITICAL_BATTERY = 5;

/**
 * While `enabled` is true, reads the device's location and reports it to the
 * backend immediately and then every `intervalMs`. Turning `enabled` off stops
 * all timers at once. The browser's own permission prompt gates every read, so
 * nothing is captured without the person's explicit OS-level consent.
 */
export const useLocationSharing = (
  enabled: boolean,
  intervalMs: number = 3 * 60 * 1000,
) => {
  const { mutateAsync } = useReportLocation();
  const [status, setStatus] = useState<SharingStatus>("off");
  const [error, setError] = useState<string | null>(null);
  const [lastReportedAt, setLastReportedAt] = useState<Date | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const reportOnce = useCallback(async () => {
    try {
      setStatus((prev) => (prev === "active" ? prev : "starting"));
      const pos = await getDevicePosition();
      const lowBattery =
        pos.batteryPercent !== null && pos.batteryPercent <= CRITICAL_BATTERY;
      await mutateAsync({
        latitude: pos.latitude,
        longitude: pos.longitude,
        accuracyMeters: pos.accuracyMeters,
        batteryPercent: pos.batteryPercent,
        kind: lowBattery ? "low_battery" : "regular",
      });
      setLastReportedAt(new Date());
      setError(null);
      setStatus("active");
    } catch (err) {
      const isDenied =
        typeof err === "object" &&
        err !== null &&
        "code" in err &&
        (err as GeolocationPositionError).code === 1;
      setError(
        isDenied
          ? "Location permission was denied. Allow location access to share."
          : err instanceof Error
            ? err.message
            : "Couldn't read your location just now.",
      );
      setStatus("error");
    }
  }, [mutateAsync]);

  useEffect(() => {
    if (!enabled) {
      setStatus("off");
      setError(null);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    void reportOnce();
    timerRef.current = setInterval(() => void reportOnce(), intervalMs);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [enabled, intervalMs, reportOnce]);

  return { status, error, lastReportedAt, reportNow: reportOnce };
};
