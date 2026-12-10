import { z } from "zod";

// Star ratings on downloads: rules shared by the form, the server and their tests.
export const RATING_MAX = 5;

/** One rating per device per download; the device id is a random value kept in the visitor's browser. */
export const ratingSchema = z.object({
  resourceId: z.string().uuid(),
  stars: z.number().int().min(1).max(RATING_MAX),
  device: z.string().regex(/^[A-Za-z0-9-]{16,64}$/),
  captchaToken: z.string().max(4000).default(""),
});

/** Average shown to visitors, to one decimal; null until someone has rated. */
export function ratingAverage(sum: number, count: number) {
  if (!Number.isFinite(sum) || !Number.isFinite(count) || count <= 0) return null;
  return Math.round(Math.min(RATING_MAX, Math.max(1, sum / count)) * 10) / 10;
}
