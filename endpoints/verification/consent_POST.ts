import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import { verificationDisclosure } from "../../helpers/verificationDisclosure";
import { schema, OutputType } from "./consent_POST.schema";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    if (input.action === "withdraw") {
      await db
        .updateTable("verificationConsents")
        .set({ withdrawnAt: new Date() })
        .where("userId", "=", user.id)
        .where("withdrawnAt", "is", null)
        .execute();
      return new Response(
        superjson.stringify({
          hasActiveConsent: false,
          grantedAt: null,
        } satisfies OutputType),
        { headers: { "Content-Type": "application/json" } },
      );
    }

    const inserted = await db
      .insertInto("verificationConsents")
      .values({
        userId: user.id,
        disclosureVersion: verificationDisclosure.version,
      })
      .returning("grantedAt")
      .executeTakeFirstOrThrow();

    return new Response(
      superjson.stringify({
        hasActiveConsent: true,
        grantedAt: inserted.grantedAt,
      } satisfies OutputType),
      { headers: { "Content-Type": "application/json" } },
    );
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return new Response(superjson.stringify({ error: "Not authenticated" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
    const message =
      error instanceof Error ? error.message : "Failed to update consent";
    console.error("verification/consent POST error:", error);
    return new Response(superjson.stringify({ error: message }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
}
