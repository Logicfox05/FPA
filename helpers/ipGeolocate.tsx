export type IpLocation = {
  latitude: number;
  longitude: number;
  city: string | null;
  country: string | null;
};

function isPrivateIp(ip: string): boolean {
  return (
    ip === "" ||
    ip === "::1" ||
    ip.startsWith("127.") ||
    ip.startsWith("10.") ||
    ip.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ||
    ip.startsWith("fc") ||
    ip.startsWith("fd")
  );
}

/**
 * Approximate location of an IP address via ipinfo.io. Returns null (not an
 * error) when the token is missing, the IP is private/local, or the lookup
 * fails — the caller then treats the IP signal as unavailable.
 */
export async function ipGeolocate(ip: string): Promise<IpLocation | null> {
  const env = process.env as Record<string, string | undefined>;
  const token = env.IPINFO_TOKEN;
  if (!token || isPrivateIp(ip)) return null;

  try {
    const res = await fetch(
      `https://ipinfo.io/${encodeURIComponent(ip)}?token=${token}`,
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      loc?: string;
      city?: string;
      country?: string;
      bogon?: boolean;
    };
    if (data.bogon || !data.loc) return null;
    const [latStr, lngStr] = data.loc.split(",");
    const latitude = Number(latStr);
    const longitude = Number(lngStr);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
    return {
      latitude,
      longitude,
      city: data.city ?? null,
      country: data.country ?? null,
    };
  } catch {
    return null;
  }
}
