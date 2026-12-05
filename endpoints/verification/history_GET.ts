import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import { OutputType } from "./history_GET.schema";
import superjson from "superjson";

function addressString(parts: Array<string | null>): string {
  const kept = parts.filter(Boolean);
  return kept.length ? kept.join(", ") : "Address unavailable";
}

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);

    // Owner-only: scoped strictly to the signed-in user's own events.
    const rows = await db
      .selectFrom("verificationEvents")
      .select([
        "id",
        "createdAt",
        "flagged",
        "flagReason",
        "geocodedRoad",
        "geocodedCity",
        "geocodedState",
        "geocodedCountry",
        "ipCity",
        "ipCountry",
        "ipDistanceKm",
        "declaredDistanceKm",
      ])
      .where("userId", "=", user.id)
      .orderBy("createdAt", "desc")
      .limit(100)
      .execute();

    const output: OutputType = {
      items: rows.map((r) => ({
        id: r.id,
        createdAt: r.createdAt,
        flagged: r.flagged,
        flagReason: r.flagReason,
        address: addressString([
          r.geocodedRoad,
          r.geocodedCity,
          r.geocodedState,
          r.geocodedCountry,
        ]),
        ipCity: r.ipCity,
        ipCountry: r.ipCountry,
        ipDistanceKm: r.ipDistanceKm,
        declaredDistanceKm: r.declaredDistanceKm,
      })),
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
    console.error("verification/history error:", error);
    return new Response(
      superjson.stringify({ error: "Failed to load verification history" }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }
}
