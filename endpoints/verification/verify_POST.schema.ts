import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  gps: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    accuracyMeters: z.number().min(0).max(100000).nullable().optional(),
  }),
  declared: z
    .object({
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
    })
    .nullable()
    .optional(),
});

export type InputType = z.infer<typeof schema>;

export type VerifyResult = {
  flagged: boolean;
  reasons: string[];
  geocoded: {
    road: string | null;
    city: string | null;
    state: string | null;
    country: string | null;
  };
  ip: {
    latitude: number;
    longitude: number;
    city: string | null;
    country: string | null;
  } | null;
  ipDistanceKm: number | null;
  declaredDistanceKm: number | null;
  ipAvailable: boolean;
  createdAt: Date;
};

export type OutputType = VerifyResult;

export const postVerifyLocation = async (
  body: InputType,
  init?: RequestInit,
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/verification/verify`, {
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
