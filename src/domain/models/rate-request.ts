import { z } from "zod";
import { AddressSchema } from "./address.js";
import { PackageSchema } from "./package.js";

/**
 * Shipping rate request (internal API).
 * Callers use origin/destination; carriers never see these names.
 */
export const RateRequestSchema = z.object({
  origin: AddressSchema,
  destination: AddressSchema,
  packages: z
    .array(PackageSchema)
    .min(1, "At least one package is required")
    .max(50, "Maximum 50 packages per request"),
  serviceLevel: z.string().max(10).optional(),
});

export type RateRequest = z.infer<typeof RateRequestSchema>;
