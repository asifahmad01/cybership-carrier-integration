/**
 * End-to-end: auth token lifecycle (acquire, reuse, refresh on expiry).
 * Calls carrierService.getRates(). HTTP stubbed via nock.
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
  origin: { addressLine1: "123 Main", city: "Atlanta", postalCode: "30339", countryCode: "US" },
  destination: { addressLine1: "456 Oak", city: "Seattle", postalCode: "98101", countryCode: "US" },
  packages: [{ length: 10, width: 8, height: 6, weight: 5 }],
};

describe("auth-lifecycle (E2E via carrierService.getRates)", () => {
  beforeAll(() => {
    nock.disableNetConnect();
    nock.enableNetConnect(/localhost|127\.0\.0\.1/);
  });
  afterAll(() => nock.enableNetConnect());

  it("acquires token on first getRates call", async () => {
    let oauthCount = 0;
    nock(UPS_OAUTH_URL).post("").reply(() => {
      oauthCount++;
      return [200, fixtures.oauthSuccess()];
    });
    nock(UPS_BASE_URL).post("/Rate").reply(200, fixtures.rateSuccess());

    const service = new CarrierService({ config: TEST_CONFIG });
    await service.getRates(VALID_REQUEST);

    expect(oauthCount).toBe(1);
  });

  it("reuses cached token on second getRates call (no new OAuth request)", async () => {
    let oauthCount = 0;
    nock(UPS_OAUTH_URL).post("").reply(() => {
      oauthCount++;
      return [200, fixtures.oauthSuccess()];
    });
    nock(UPS_BASE_URL).post("/Rate").reply(200, fixtures.rateSuccess());

    const service = new CarrierService({ config: TEST_CONFIG });
    await service.getRates(VALID_REQUEST);
    await service.getRates(VALID_REQUEST);

    expect(oauthCount).toBe(1);
  });

  it("refreshes token when expired (short expires_in, wait past expiry, then call)", async () => {
    let oauthCount = 0;
    nock(UPS_OAUTH_URL)
      .post("")
      .times(2)
      .reply(() => {
        oauthCount++;
        return [200, { access_token: `token-${oauthCount}`, expires_in: 1 }];
      });
    nock(UPS_BASE_URL).post("/Rate").times(2).reply(200, fixtures.rateSuccess());

    const service = new CarrierService({ config: TEST_CONFIG });
    await service.getRates(VALID_REQUEST);
    await new Promise((r) => setTimeout(r, 1200));
    await service.getRates(VALID_REQUEST);

    expect(oauthCount).toBe(2);
  });
});
