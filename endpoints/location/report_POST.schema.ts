import { z } from "zod";
import superjson from "superjson";
import { LocationKindArrayValues } from "../../helpers/schema";

export const schema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracyMeters: z.number().min(0).max(100000).nullable().optional(),
  batteryPercent: z.number().int().min(0).max(100).nullable().optional(),
  photoUrl: z.string().url().max(2000).nullable().optional(),
  kind: z.enum(LocationKindArrayValues).default("regular"),
});

export type InputType = z.input<typeof schema>;

export type OutputType = {
  ok: true;
  recordedAt: Date;
};

export const postReportLocation = async (
  body: InputType,
  init?: RequestInit,
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/location/report`, {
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
