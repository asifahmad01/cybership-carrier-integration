import { z } from "zod";

/**
 * Postal address schema with validation rules for carrier APIs.
 */
export const AddressSchema = z.object({
  addressLine1: z
    .string()
    .min(1, "Address line 1 is required")
    .max(35, "Address line 1 must be at most 35 characters"),
  addressLine2: z.string().max(35).optional(),
  addressLine3: z.string().max(35).optional(),
  city: z
    .string()
    .min(1, "City is required")
    .max(30, "City must be at most 30 characters"),
  stateProvinceCode: z.string().max(5).optional(),
  postalCode: z
    .string()
    .min(1, "Postal code is required")
    .max(9, "Postal code must be at most 9 characters")
    .regex(/^[A-Za-z0-9\s-]+$/, "Postal code contains invalid characters"),
  countryCode: z
    .string()
    .length(2, "Country code must be 2 characters (ISO 3166-1 alpha-2)")
    .regex(/^[A-Z]{2}$/, "Country code must be uppercase letters"),
});

export type Address = z.infer<typeof AddressSchema>;
