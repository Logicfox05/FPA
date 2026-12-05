import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { getUserPrimaryCircle } from "../../helpers/getUserPrimaryCircle";
import { getActiveVerificationConsent } from "../../helpers/getActiveVerificationConsent";
import { reverseGeocode } from "../../helpers/reverseGeocode";
import { ipGeolocate } from "../../helpers/ipGeolocate";
import { evaluateVerification } from "../../helpers/evaluateVerification";
import { sendVerificationToSheet } from "../../helpers/sendVerificationToSheet";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import { schema, OutputType } from "./verify_POST.schema";
import superjson from "superjson";

// Configurable thresholds. IP geolocation is coarse, so GPS<->IP is generous;
// a user-declared place should be close to their real GPS.
const IP_MAX_KM = 50;
const DECLARED_MAX_KM = 1;
// Mirror of the scheduled job's retention, enforced opportunistically here too
// so old data is pruned even on plans where scheduled jobs don't run.
const RETENTION_DAYS = 30;

function addressString(g: {
  road: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
}): string {
  const parts = [g.road, g.city, g.state, g.country].filter(Boolean);
  return parts.length ? parts.join(", ") : "Address unavailable";
}

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const consent = await getActiveVerificationConsent(user.id);
    if (!consent) {
      return new Response(
        superjson.stringify({
          error: "Please consent to location verification first.",
        }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      );
    }

    const json = superjson.parse(await request.text());
    const input = schema.parse(json);
    const declared = input.declared ?? null;

    const ipAddress = request.headers.get("x-floot-client-ip") ?? "";
    const [ipLoc, geocoded] = await Promise.all([
      ipGeolocate(ipAddress),
      reverseGeocode(input.gps.latitude, input.gps.longitude),
    ]);

    const evalRes = evaluateVerification({
      gps: { latitude: input.gps.latitude, longitude: input.gps.longitude },
      declared,
      ip: ipLoc ? { latitude: ipLoc.latitude, longitude: ipLoc.longitude } : null,
      ipMaxKm: IP_MAX_KM,
      declaredMaxKm: DECLARED_MAX_KM,
    });

    const flagReason = evalRes.reasons.length
      ? evalRes.reasons.join(",")
      : null;

    const circleResult = await getUserPrimaryCircle(user.id);

    const inserted = await db
      .insertInto("verificationEvents")
      .values({
        userId: user.id,
        circleId: circleResult?.circle.id ?? null,
        consentId: consent.id,
        gpsLatitude: input.gps.latitude,
        gpsLongitude: input.gps.longitude,
        gpsAccuracyMeters: input.gps.accuracyMeters ?? null,
        declaredLatitude: declared?.latitude ?? null,
        declaredLongitude: declared?.longitude ?? null,
        ipLatitude: ipLoc?.latitude ?? null,
        ipLongitude: ipLoc?.longitude ?? null,
        ipCity: ipLoc?.city ?? null,
        ipCountry: ipLoc?.country ?? null,
        geocodedRoad: geocoded.road,
        geocodedCity: geocoded.city,
        geocodedState: geocoded.state,
        geocodedCountry: geocoded.country,
        ipDistanceKm: evalRes.ipDistanceKm,
        declaredDistanceKm: evalRes.declaredDistanceKm,
        flagged: evalRes.flagged,
        flagReason,
      })
      .returning("createdAt")
      .executeTakeFirstOrThrow();

    await sendVerificationToSheet({
      email: user.email,
      displayName: user.displayName,
      flagged: evalRes.flagged,
      flagReason,
      geocodedAddress: addressString(geocoded),
      ipLocation: ipLoc
        ? `${ipLoc.city ?? "?"}, ${ipLoc.country ?? "?"}`
        : "unavailable",
      ipDistanceKm: evalRes.ipDistanceKm,
      declaredDistanceKm: evalRes.declaredDistanceKm,
      createdAt: inserted.createdAt,
    });

    // Opportunistic retention: drop this user's own events past the window.
    await db
      .deleteFrom("verificationEvents")
      .where("userId", "=", user.id)
      .where(
        "createdAt",
        "<",
        new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000),
      )
      .execute();

    const output: OutputType = {
      flagged: evalRes.flagged,
      reasons: evalRes.reasons,
      geocoded,
      ip: ipLoc,
      ipDistanceKm: evalRes.ipDistanceKm,
      declaredDistanceKm: evalRes.declaredDistanceKm,
      ipAvailable: evalRes.ipAvailable,
      createdAt: inserted.createdAt,
    };

    return new Response(superjson.stringify(output), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return new Response(superjson.stringify({ error: "Not authenticated" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
    const message =
      error instanceof Error ? error.message : "Verification failed";
    console.error("verification/verify error:", error);
    return new Response(superjson.stringify({ error: message }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
}
