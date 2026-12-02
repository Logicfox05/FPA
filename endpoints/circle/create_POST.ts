import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import { schema, OutputType } from "./create_POST.schema";
import { customAlphabet } from "nanoid";
import superjson from "superjson";

// No ambiguous characters (0/O, 1/I) so codes are easy to read aloud and type.
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const makeCode = customAlphabet(CODE_ALPHABET, 7);

async function generateUniqueInviteCode(): Promise<string> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const code = makeCode();
    const existing = await db
      .selectFrom("circles")
      .select("id")
      .where("inviteCode", "=", code)
      .executeTakeFirst();
    if (!existing) return code;
  }
  throw new Error("Could not generate a unique invite code, please try again");
}

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    const inviteCode = await generateUniqueInviteCode();

    const circleId = await db.transaction().execute(async (trx) => {
      const circle = await trx
        .insertInto("circles")
        .values({
          name: input.name,
          inviteCode,
          adminUserId: user.id,
        })
        .returning("id")
        .executeTakeFirstOrThrow();

      await trx
        .insertInto("circleMembers")
        .values({
          circleId: circle.id,
          userId: user.id,
          relationship: input.relationship ?? null,
          sharingEnabled: false,
          consentedAt: new Date(),
        })
        .execute();

      return circle.id;
    });

    return new Response(
      superjson.stringify({ circleId, inviteCode } satisfies OutputType),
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
      error instanceof Error ? error.message : "Failed to create circle";
    console.error("circle/create error:", error);
    return new Response(superjson.stringify({ error: message }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
}
