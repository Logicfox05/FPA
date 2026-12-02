import { useEffect, useRef, useState, useCallback } from "react";
import { useReportLocation } from "./useReportLocation";

export type SharingStatus = "off" | "starting" | "active" | "error";

async function getBatteryPercent(): Promise<number | null> {
  try {
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{ level: number }>;
    };
    if (typeof nav.getBattery === "function") {
      const battery = await nav.getBattery();
      return Math.round(battery.level * 100);
    }
  } catch {
    // Battery API is unavailable (iOS Safari, etc.) — report location without it.
  }
  return null;
}

function getCurrentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("This device can't provide a location."));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 10000,
    });
  });
}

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
      const position = await getCurrentPosition();
      const batteryPercent = await getBatteryPercent();
      await mutateAsync({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracyMeters: position.coords.accuracy ?? null,
        batteryPercent,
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
