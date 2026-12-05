import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import { verificationDisclosure } from "../../helpers/verificationDisclosure";
import { OutputType } from "./consent_GET.schema";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);

    const latest = await db
      .selectFrom("verificationConsents")
      .selectAll()
      .where("userId", "=", user.id)
      .orderBy("grantedAt", "desc")
      .limit(1)
      .executeTakeFirst();

    const active = !!latest && latest.withdrawnAt === null;

    const output: OutputType = {
      hasActiveConsent: active,
      grantedAt: active ? latest.grantedAt : null,
      consentedVersion: latest?.disclosureVersion ?? null,
      currentVersion: verificationDisclosure.version,
      needsReconsent:
        active && latest.disclosureVersion !== verificationDisclosure.version,
      disclosure: {
        title: verificationDisclosure.title,
        bullets: verificationDisclosure.bullets,
      },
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
    console.error("verification/consent GET error:", error);
    return new Response(
      superjson.stringify({ error: "Failed to load consent status" }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }
}
