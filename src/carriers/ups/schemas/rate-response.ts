import { z } from "zod";

/**
 * UPS rate response schema (matches UPS API structure).
 */
export const UPSRateResponseSchema = z.object({
  RateResponse: z.object({
    Response: z.object({
      ResponseStatus: z
        .object({
          Code: z.string(),
          Description: z.string(),
        })
        .optional(),
    }),
    RatedShipment: z.array(
      z.object({
        Service: z.object({
          Code: z.string(),
          Name: z.string().optional(),
        }),
        TotalShipmentCharge: z.object({
          CurrencyCode: z.string(),
          MonetaryValue: z.string(),
        }),
        TimeInTransit: z
          .object({
            BusinessDaysInTransit: z.string().optional(),
            Pickup: z
              .object({
                Date: z.string().optional(),
              })
              .optional(),
          })
          .optional(),
      })
    ).optional(),
  }),
});

export type UPSRateResponse = z.infer<typeof UPSRateResponseSchema>;
