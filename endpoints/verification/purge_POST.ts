import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import { schema, OutputType } from "./purge_POST.schema";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const json = superjson.parse(await request.text());
    schema.parse(json);

    const result = await db
      .deleteFrom("verificationEvents")
      .where("userId", "=", user.id)
      .executeTakeFirst();

    return new Response(
      superjson.stringify({
        deleted: Number(result.numDeletedRows ?? 0),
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
    console.error("verification/purge error:", error);
    return new Response(
      superjson.stringify({ error: "Failed to delete verification history" }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }
}
