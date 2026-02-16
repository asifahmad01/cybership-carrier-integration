import type { RateResponse, RateQuote } from "../../domain/models/index.js";
import { UPSRateResponseSchema } from "./schemas/rate-response.js";
import type { UPSRateResponse } from "./schemas/rate-response.js";
import { createMalformedResponseError } from "../../domain/errors/index.js";
import { logger } from "../../core/logger/index.js";

const CONTEXT = { carrier: "ups", operation: "RATE" };

/**
 * Maps UPS API response → domain RateResponse.
 * Validates UPS payload with Zod before mapping; callers receive normalized quotes.
 */
export class UpsRateResponseMapper {
  /**
   * Parses and validates UPS response, then maps to domain RateResponse.
   * Throws CarrierError (MALFORMED_RESPONSE) if validation fails.
   */
  map(upsPayload: unknown): RateResponse {
    const parsed = UPSRateResponseSchema.safeParse(upsPayload);
    if (!parsed.success) {
      logger.error("UPS rate response validation failed", {
        issues: parsed.error.issues,
        raw: upsPayload,
      });
      const snippet =
        typeof upsPayload === "string"
          ? upsPayload.slice(0, 200)
          : JSON.stringify(upsPayload)?.slice(0, 200);
      throw createMalformedResponseError(
        "Invalid UPS rate response",
        CONTEXT,
        snippet
      );
    }
    return this.toRateResponse(parsed.data);
  }

  private toRateResponse(ups: UPSRateResponse): RateResponse {
    const rated = ups.RateResponse.RatedShipment ?? [];
    const quotes: RateQuote[] = rated.map((r) => {
      const transitDays = r.TimeInTransit?.BusinessDaysInTransit
        ? parseInt(r.TimeInTransit.BusinessDaysInTransit, 10)
        : undefined;
      const deliveryDate = r.TimeInTransit?.Pickup?.Date;
      return {
        carrier: "ups",
        service: r.Service.Name ?? r.Service.Code,
        totalCost: parseFloat(r.TotalShipmentCharge.MonetaryValue),
        currency: r.TotalShipmentCharge.CurrencyCode,
        ...((transitDays != null || deliveryDate) && {
          deliveryEstimate: {
            ...(transitDays != null && { transitDays }),
            ...(deliveryDate && { deliveryDate }),
          },
        }),
      };
    });
    return { quotes };
  }
}
