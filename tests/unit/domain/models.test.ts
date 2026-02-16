import { describe, it, expect } from "vitest";
import {
  AddressSchema,
  PackageSchema,
  RateRequestSchema,
  RateResponseSchema,
  RateQuoteSchema,
} from "@/domain/models/index.js";

describe("AddressSchema", () => {
  it("accepts valid address", () => {
    const addr = {
      addressLine1: "123 Main St",
      city: "Atlanta",
      postalCode: "30339",
      countryCode: "US",
    };
    expect(AddressSchema.parse(addr)).toEqual(addr);
  });

  it("rejects missing required fields", () => {
    expect(() => AddressSchema.parse({})).toThrow();
    expect(() => AddressSchema.parse({ addressLine1: "x", city: "y" })).toThrow(); // missing postalCode, countryCode
  });

  it("rejects invalid country code", () => {
    expect(() =>
      AddressSchema.parse({
        addressLine1: "123 Main",
        city: "Atlanta",
        postalCode: "30339",
        countryCode: "USA",
      })
    ).toThrow();
  });
});

describe("PackageSchema", () => {
  it("accepts valid package", () => {
    const pkg = { length: 10, width: 8, height: 6, weight: 5 };
    const parsed = PackageSchema.parse(pkg);
    expect(parsed).toMatchObject(pkg);
    expect(parsed.dimensionUnit).toBe("IN");
    expect(parsed.weightUnit).toBe("LBS");
  });

  it("rejects invalid dimensions", () => {
    expect(() =>
      PackageSchema.parse({ length: -1, width: 5, height: 5, weight: 5 })
    ).toThrow();
    expect(() =>
      PackageSchema.parse({ length: 200, width: 5, height: 5, weight: 5 })
    ).toThrow();
  });
});

describe("RateRequestSchema", () => {
  const validOrigin = {
    addressLine1: "123 Main",
    city: "Atlanta",
    postalCode: "30339",
    countryCode: "US",
  };
  const validDestination = {
    addressLine1: "456 Oak",
    city: "Seattle",
    postalCode: "98101",
    countryCode: "US",
  };

  it("accepts valid rate request with origin/destination", () => {
    const req = {
      origin: validOrigin,
      destination: validDestination,
      packages: [{ length: 10, width: 8, height: 6, weight: 5 }],
    };
    const parsed = RateRequestSchema.parse(req);
    expect(parsed.origin).toEqual(validOrigin);
    expect(parsed.destination).toEqual(validDestination);
  });

  it("accepts optional serviceLevel", () => {
    const req = {
      origin: validOrigin,
      destination: validDestination,
      packages: [{ length: 10, width: 8, height: 6, weight: 5 }],
      serviceLevel: "03",
    };
    const parsed = RateRequestSchema.parse(req);
    expect(parsed.serviceLevel).toBe("03");
  });

  it("rejects empty packages", () => {
    expect(() =>
      RateRequestSchema.parse({
        origin: validOrigin,
        destination: validDestination,
        packages: [],
      })
    ).toThrow();
  });
});

describe("RateQuoteSchema / RateResponseSchema", () => {
  it("accepts valid rate quote", () => {
    const quote = {
      carrier: "ups",
      service: "Ground",
      totalCost: 15.99,
      currency: "USD",
    };
    expect(RateQuoteSchema.parse(quote)).toEqual(quote);
  });

  it("accepts quote with deliveryEstimate", () => {
    const quote = {
      carrier: "ups",
      service: "Ground",
      totalCost: 15.99,
      currency: "USD",
      deliveryEstimate: { transitDays: 3, deliveryDate: "2025-02-18" },
    };
    expect(RateQuoteSchema.parse(quote)).toEqual(quote);
  });

  it("accepts valid rate response", () => {
    const res = {
      quotes: [
        {
          carrier: "ups",
          service: "Ground",
          totalCost: 15.99,
          currency: "USD",
        },
      ],
    };
    expect(RateResponseSchema.parse(res)).toEqual(res);
  });
});
