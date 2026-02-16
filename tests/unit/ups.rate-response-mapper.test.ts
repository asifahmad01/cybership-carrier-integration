import { describe, it, expect } from "vitest";
import { UpsRateResponseMapper } from "@/carriers/ups/ups.rate-response-mapper.js";
import { CarrierError } from "@/domain/errors/index.js";

describe("UpsRateResponseMapper", () => {
  const mapper = new UpsRateResponseMapper();

  const validUpsResponse = {
    RateResponse: {
      Response: { ResponseStatus: { Code: "1", Description: "Success" } },
      RatedShipment: [
        {
          Service: { Code: "03", Name: "Ground" },
          TotalShipmentCharge: { CurrencyCode: "USD", MonetaryValue: "15.99" },
          TimeInTransit: { BusinessDaysInTransit: "3", Pickup: { Date: "2025-02-18" } },
        },
      ],
    },
  };

  it("maps valid UPS response to domain RateResponse", () => {
    const result = mapper.map(validUpsResponse);

    expect(result.quotes).toHaveLength(1);
    expect(result.quotes[0]).toMatchObject({
      carrier: "ups",
      service: "Ground",
      totalCost: 15.99,
      currency: "USD",
      deliveryEstimate: { transitDays: 3, deliveryDate: "2025-02-18" },
    });
  });

  it("validates UPS payload before mapping and throws CarrierError on invalid shape", () => {
    expect(() => mapper.map({})).toThrow(CarrierError);
    expect(() => mapper.map({ RateResponse: {} })).toThrow(CarrierError);
    expect(() => mapper.map(null)).toThrow(CarrierError);

    let err: CarrierError | null = null;
    try {
      mapper.map({ invalid: "shape" });
    } catch (e) {
      err = e as CarrierError;
    }
    expect(err).toBeInstanceOf(CarrierError);
    expect(err!.statusCode).toBe(502);
    expect(err!.details?.upstreamMessage).toContain("schema");
  });

  it("handles empty RatedShipment", () => {
    const result = mapper.map({
      RateResponse: {
        Response: {},
        RatedShipment: [],
      },
    });
    expect(result.quotes).toHaveLength(0);
  });
});
