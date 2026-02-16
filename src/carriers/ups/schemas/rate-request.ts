import { z } from "zod";

/**
 * UPS-specific rate request payload schema (internal).
 */
export const UPSRateRequestSchema = z.object({
  RateRequest: z.object({
    Request: z.object({
      RequestOption: z.string().optional(),
      TransactionReference: z
        .object({
          CustomerContext: z.string().optional(),
        })
        .optional(),
    }),
    Shipment: z.object({
      Shipper: z.object({
        Address: z.object({
          AddressLine: z.array(z.string()).optional(),
          City: z.string(),
          StateProvinceCode: z.string().optional(),
          PostalCode: z.string(),
          CountryCode: z.string(),
        }),
      }),
      ShipTo: z.object({
        Address: z.object({
          AddressLine: z.array(z.string()).optional(),
          City: z.string(),
          StateProvinceCode: z.string().optional(),
          PostalCode: z.string(),
          CountryCode: z.string(),
        }),
      }),
      Package: z.array(
        z.object({
          Dimensions: z.object({
            Length: z.string(),
            Width: z.string(),
            Height: z.string(),
            Unit: z.object({
              Code: z.string(),
            }),
          }),
          PackageWeight: z.object({
            Weight: z.string(),
            Unit: z.object({
              Code: z.string(),
            }),
          }),
        })
      ),
    }),
  }),
});

export type UPSRateRequest = z.infer<typeof UPSRateRequestSchema>;
