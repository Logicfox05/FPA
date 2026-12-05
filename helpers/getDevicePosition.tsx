export type DevicePosition = {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  batteryPercent: number | null;
};

async function readBatteryPercent(): Promise<number | null> {
  try {
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{ level: number }>;
    };
    if (typeof nav.getBattery === "function") {
      const battery = await nav.getBattery();
      return Math.round(battery.level * 100);
    }
  } catch {
    // Battery API unavailable (iOS Safari, etc.) — carry on without it.
  }
  return null;
}

/**
 * Reads the device's current location (via the browser's own permission prompt)
 * plus battery level. Shared by continuous sharing and one-off actions like SOS
 * so they all request location the same, consent-gated way.
 */
export async function getDevicePosition(): Promise<DevicePosition> {
  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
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
  const batteryPercent = await readBatteryPercent();
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracyMeters: position.coords.accuracy ?? null,
    batteryPercent,
  };
}
