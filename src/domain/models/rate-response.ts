import { z } from "zod";

/**
 * Single rate quote from a carrier (internal API).
 * Callers never see UPS/carrier-specific shapes.
 */
export const RateQuoteSchema = z.object({
  carrier: z.string(),
  service: z.string(),
  totalCost: z.number().nonnegative(),
  currency: z.string().length(3),
  deliveryEstimate: z
    .object({
      transitDays: z.number().int().nonnegative().optional(),
      deliveryDate: z.string().optional(),
    })
    .optional(),
});

/**
 * Rate response: list of quotes (internal API).
 */
export const RateResponseSchema = z.object({
  quotes: z.array(RateQuoteSchema),
  requestedAt: z.string().datetime().optional(),
  requestId: z.string().optional(),
});

export type RateQuote = z.infer<typeof RateQuoteSchema>;
export type RateResponse = z.infer<typeof RateResponseSchema>;
