export type GeocodeResult = {
  road: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
};

const EMPTY: GeocodeResult = {
  road: null,
  city: null,
  state: null,
  country: null,
};

/**
 * Reverse-geocodes GPS coordinates to road/city/state/country via OpenCage.
 * Returns all-null (not an error) when the API key is absent or the lookup
 * fails, so verification degrades gracefully to "address unavailable".
 */
export async function reverseGeocode(
  latitude: number,
  longitude: number,
): Promise<GeocodeResult> {
  const env = process.env as Record<string, string | undefined>;
  const key = env.OPENCAGE_API_KEY;
  if (!key) return EMPTY;

  try {
    const url = `https://api.opencagedata.com/geocode/v1/json?q=${latitude}+${longitude}&key=${key}&no_annotations=1&limit=1&language=en`;
    const res = await fetch(url);
    if (!res.ok) return EMPTY;
    const data = (await res.json()) as {
      results?: Array<{ components?: Record<string, string> }>;
    };
    const c = data.results?.[0]?.components;
    if (!c) return EMPTY;
    return {
      road: c.road ?? c.pedestrian ?? c.footway ?? null,
      city: c.city ?? c.town ?? c.village ?? c.suburb ?? null,
      state: c.state ?? c.region ?? null,
      country: c.country ?? null,
    };
  } catch {
    return EMPTY;
  }
}
