import { describe, it, expect } from "vitest";
import { UpsRateRequestBuilder } from "@/carriers/ups/ups.rate-request-builder.js";
import { ValidationError } from "@/domain/errors/index.js";

describe("UpsRateRequestBuilder", () => {
  const validRequest = {
    origin: {
      addressLine1: "123 Main",
      city: "Atlanta",
      postalCode: "30339",
      countryCode: "US",
    },
    destination: {
      addressLine1: "456 Oak",
      city: "Seattle",
      postalCode: "98101",
      countryCode: "US",
    },
    packages: [{ length: 10, width: 8, height: 6, weight: 5 }],
  };

  it("builds UPS payload from valid RateRequest", () => {
    const builder = new UpsRateRequestBuilder();
    const payload = builder.build(validRequest);

    expect(payload.RateRequest.Request.RequestOption).toBe("Shop");
    expect(payload.RateRequest.Shipment.Shipper.Address.City).toBe("Atlanta");
    expect(payload.RateRequest.Shipment.ShipTo.Address.City).toBe("Seattle");
    expect(payload.RateRequest.Shipment.Package).toHaveLength(1);
    expect(payload.RateRequest.Shipment.Package[0].Dimensions.Length).toBe("10");
    expect(payload.RateRequest.Shipment.Package[0].PackageWeight.Weight).toBe("5");
  });

  it("validates input domain before build", () => {
    const builder = new UpsRateRequestBuilder();
    expect(() => builder.build({})).toThrow(ValidationError);
    expect(() => builder.build({ origin: {}, destination: {}, packages: [] })).toThrow(ValidationError);
  });

  it("optionally validates built UPS request when validateOutput=true", () => {
    const builder = new UpsRateRequestBuilder({ validateOutput: true });
    const payload = builder.build(validRequest);
    expect(payload.RateRequest.Shipment.Package).toHaveLength(1);
  });
});
