import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  inviteCode: z.string().trim().min(4, "Enter an invite code").max(16),
  relationship: z.string().trim().max(40).optional(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  circleId: number;
  circleName: string;
  alreadyMember: boolean;
};

export const postJoinCircle = async (
  body: InputType,
  init?: RequestInit,
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/circle/join`, {
    method: "POST",
    body: superjson.stringify(validatedInput),
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!result.ok) {
    const errorObject = superjson.parse<{ error: string }>(await result.text());
    throw new Error(errorObject.error);
  }
  return superjson.parse<OutputType>(await result.text());
};
