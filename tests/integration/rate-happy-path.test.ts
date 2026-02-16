/**
 * End-to-end: request payloads built correctly, successful responses parsed + normalized.
 * Calls carrierService.getRates() (public API). HTTP stubbed via nock at boundary.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import nock from "nock";
import { CarrierService } from "@/service/carrier-service.js";
import * as fixtures from "../fixtures/ups/index.js";

const UPS_OAUTH_URL = "https://onlinetools.ups.com/security/v1/oauth/token";
const UPS_BASE_URL = "https://onlinetools.ups.com/ship/v1";

const TEST_CONFIG = {
  upsClientId: "test",
  upsClientSecret: "secret",
  upsBaseUrl: UPS_BASE_URL,
  upsOauthUrl: UPS_OAUTH_URL,
  httpTimeoutMs: 5000,
  logLevel: "error" as const,
};

const VALID_REQUEST = {
  origin: {
    addressLine1: "123 Main St",
    city: "Atlanta",
    postalCode: "30339",
    countryCode: "US",
  },
  destination: {
    addressLine1: "456 Oak Ave",
    city: "Seattle",
    postalCode: "98101",
    countryCode: "US",
  },
  packages: [{ length: 10, width: 8, height: 6, weight: 5 }],
};

describe("rate-happy-path (E2E via carrierService.getRates)", () => {
  beforeAll(() => {
    nock.disableNetConnect();
    nock.enableNetConnect(/localhost|127\.0\.0\.1/);
  });
  afterAll(() => nock.enableNetConnect());

  it("request payload built correctly (origin→Shipper, destination→ShipTo, packages)", async () => {
    let capturedBody: unknown = null;
    nock(UPS_OAUTH_URL).post("").reply(200, fixtures.oauthSuccess());
    nock(UPS_BASE_URL)
      .post("/Rate", (body) => {
        capturedBody = body;
        return true;
      })
      .reply(200, fixtures.rateSuccess());

    const service = new CarrierService({ config: TEST_CONFIG });
    await service.getRates(VALID_REQUEST);

    expect(capturedBody).toBeDefined();
    const b = capturedBody as { RateRequest?: { Shipment?: unknown } };
    expect(b.RateRequest?.Shipment).toBeDefined();
    const shipment = b.RateRequest!.Shipment as {
      Shipper?: { Address?: { City?: string; PostalCode?: string } };
      ShipTo?: { Address?: { City?: string; PostalCode?: string } };
      Package?: Array<unknown>;
    };
    expect(shipment.Shipper?.Address?.City).toBe("Atlanta");
    expect(shipment.Shipper?.Address?.PostalCode).toBe("30339");
    expect(shipment.ShipTo?.Address?.City).toBe("Seattle");
    expect(shipment.ShipTo?.Address?.PostalCode).toBe("98101");
    expect(shipment.Package).toHaveLength(1);
  });

  it("successful UPS response parsed and normalized to domain RateResponse", async () => {
    nock(UPS_OAUTH_URL).post("").reply(200, fixtures.oauthSuccess());
    nock(UPS_BASE_URL).post("/Rate").reply(200, fixtures.rateSuccess());

    const service = new CarrierService({ config: TEST_CONFIG });
    const response = await service.getRates(VALID_REQUEST);

    expect(response.quotes).toHaveLength(2);
    expect(response.quotes[0]).toMatchObject({
      carrier: "ups",
      service: "UPS Ground",
      totalCost: 15.99,
      currency: "USD",
      deliveryEstimate: { transitDays: 3, deliveryDate: "2025-02-19" },
    });
    expect(response.quotes[1]).toMatchObject({
      carrier: "ups",
      service: "UPS Express",
      totalCost: 42.5,
      currency: "USD",
      deliveryEstimate: { transitDays: 1, deliveryDate: "2025-02-17" },
    });
  });
});
