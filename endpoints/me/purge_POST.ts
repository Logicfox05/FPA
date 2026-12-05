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

    // A person can always erase their OWN stored location history.
    const result = await db
      .deleteFrom("locations")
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
    console.error("me/purge error:", error);
    return new Response(
      superjson.stringify({ error: "Failed to delete your history" }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }
}
