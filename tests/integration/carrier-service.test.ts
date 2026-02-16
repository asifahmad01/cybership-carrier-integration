import { describe, it, expect, beforeAll, afterAll } from "vitest";
import nock from "nock";
import { CarrierService } from "@/service/carrier-service.js";
import type { Carrier } from "@/carriers/carrier.interface.js";

const UPS_OAUTH_URL = "https://onlinetools.ups.com/security/v1/oauth/token";
const UPS_BASE_URL = "https://onlinetools.ups.com/ship/v1";

describe("CarrierService integration (with nock)", () => {
  beforeAll(() => {
    nock.disableNetConnect();
    nock.enableNetConnect(/localhost|127\.0\.0\.1/);
  });
  afterAll(() => nock.enableNetConnect());

  it("validates rate request and throws ValidationError for invalid input", async () => {
    const service = new CarrierService({
      config: {
        upsClientId: "test",
        upsClientSecret: "secret",
        upsBaseUrl: UPS_BASE_URL,
        upsOauthUrl: UPS_OAUTH_URL,
        httpTimeoutMs: 5000,
        logLevel: "error",
      },
    });

    await expect(service.getRates({})).rejects.toThrow();
    await expect(
      service.getRates({ origin: {}, destination: {}, packages: [] })
    ).rejects.toThrow();
  });

  it("fetches rates and returns domain shapes (callers never see UPS)", async () => {
    nock(UPS_OAUTH_URL)
      .post("")
      .reply(200, { access_token: "mock-token", expires_in: 3600 });

    nock(UPS_BASE_URL)
      .post("/Rate")
      .reply(200, {
        RateResponse: {
          Response: { ResponseStatus: { Code: "1", Description: "Success" } },
          RatedShipment: [
            {
              Service: { Code: "03", Name: "Ground" },
              TotalShipmentCharge: { CurrencyCode: "USD", MonetaryValue: "15.99" },
              TimeInTransit: { BusinessDaysInTransit: "3" },
            },
          ],
        },
      });

    const service = new CarrierService({
      config: {
        upsClientId: "test",
        upsClientSecret: "secret",
        upsBaseUrl: UPS_BASE_URL,
        upsOauthUrl: UPS_OAUTH_URL,
        httpTimeoutMs: 5000,
        logLevel: "error",
      },
    });

    const response = await service.getRates({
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
    });

    expect(response.quotes).toHaveLength(1);
    expect(response.quotes[0]).toMatchObject({
      carrier: "ups",
      service: "Ground",
      totalCost: 15.99,
      currency: "USD",
      deliveryEstimate: { transitDays: 3 },
    });
  });

  it("routes to custom carriers (add FedEx = implement Carrier, register; no UPS rewrite)", async () => {
    const mockFedEx: Carrier = {
      id: "fedex",
      supportedOperations: ["rate"],
      getRates: async () => ({
        quotes: [
          { carrier: "fedex", service: "Ground", totalCost: 12.50, currency: "USD" },
        ],
      }),
    };

    const service = new CarrierService({
      config: {
        upsClientId: "x",
        upsClientSecret: "x",
        upsBaseUrl: UPS_BASE_URL,
        upsOauthUrl: UPS_OAUTH_URL,
        httpTimeoutMs: 5000,
        logLevel: "error",
      },
      carriers: [mockFedEx],
    });
    const response = await service.getRates({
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
    });

    expect(response.quotes).toHaveLength(1);
    expect(response.quotes[0]).toMatchObject({
      carrier: "fedex",
      service: "Ground",
      totalCost: 12.50,
      currency: "USD",
    });
  });
});
