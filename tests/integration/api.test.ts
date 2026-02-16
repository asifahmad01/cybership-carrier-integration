import { describe, it, expect, beforeAll, afterAll } from "vitest";
import nock from "nock";
import express from "express";
import request from "supertest";
import { loadConfig } from "@/core/config/index.js";
import { CarrierService } from "@/service/carrier-service.js";
import { registerRoutes } from "@/api/routes.js";
import { errorHandler } from "@/api/error-handler.js";

const UPS_OAUTH_URL = "https://onlinetools.ups.com/security/v1/oauth/token";
const UPS_BASE_URL = "https://onlinetools.ups.com/ship/v1";

function createApp() {
  const config: ReturnType<typeof loadConfig> = {
    upsClientId: "test",
    upsClientSecret: "secret",
    upsBaseUrl: UPS_BASE_URL,
    upsOauthUrl: UPS_OAUTH_URL,
    httpTimeoutMs: 5000,
    logLevel: "error",
    port: 3000,
  };
  const app = express();
  app.use(express.json());
  const service = new CarrierService({ config });
  registerRoutes(app, service);
  app.use(errorHandler);
  return app;
}

describe("API integration", () => {
  beforeAll(() => {
    nock.disableNetConnect();
    nock.enableNetConnect(/localhost|127\.0\.0\.1/);
  });
  afterAll(() => nock.enableNetConnect());

  it("GET /health returns ok", async () => {
    const app = createApp();
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.timestamp).toBeDefined();
  });

  it("POST /rates returns 400 for invalid input", async () => {
    const app = createApp();
    const res = await request(app).post("/rates").send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.issues).toBeDefined();
  });

  it("POST /rates returns quotes when UPS is mocked", async () => {
    nock(UPS_OAUTH_URL).post("").reply(200, { access_token: "mock", expires_in: 3600 });
    nock(UPS_BASE_URL)
      .post("/Rate")
      .reply(200, {
        RateResponse: {
          Response: { ResponseStatus: { Code: "1", Description: "Success" } },
          RatedShipment: [
            {
              Service: { Code: "03", Name: "Ground" },
              TotalShipmentCharge: { CurrencyCode: "USD", MonetaryValue: "12.50" },
              TimeInTransit: { BusinessDaysInTransit: "2" },
            },
          ],
        },
      });

    const app = createApp();
    const res = await request(app)
      .post("/rates")
      .send({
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

    expect(res.status).toBe(200);
    expect(res.body.quotes).toHaveLength(1);
    expect(res.body.quotes[0]).toMatchObject({
      carrier: "ups",
      service: "Ground",
      totalCost: 12.5,
      currency: "USD",
    });
    expect(res.body.requestedAt).toBeDefined();
  });
});
