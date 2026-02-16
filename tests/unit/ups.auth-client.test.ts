import { describe, it, expect, beforeAll, afterAll } from "vitest";
import nock from "nock";
import { UpsAuthClient } from "@/carriers/ups/ups.auth-client.js";
import { CarrierError } from "@/domain/errors/index.js";

const UPS_OAUTH_URL = "https://onlinetools.ups.com/security/v1/oauth/token";

describe("UpsAuthClient token lifecycle", () => {
  beforeAll(() => {
    nock.disableNetConnect();
    nock.enableNetConnect(/localhost|127\.0\.0\.1/);
  });
  afterAll(() => nock.enableNetConnect());

  it("acquires token on first getAccessToken() call", async () => {
    const scope = nock(UPS_OAUTH_URL)
      .post("")
      .reply(200, { access_token: "token-1", expires_in: 3600 });

    const client = new UpsAuthClient({
      clientId: "id",
      clientSecret: "secret",
      oauthUrl: UPS_OAUTH_URL,
    });

    const token = await client.getAccessToken();

    expect(token).toBe("token-1");
    expect(scope.isDone()).toBe(true);
  });

  it("reuses cached token when still valid (within expiry buffer)", async () => {
    const scope = nock(UPS_OAUTH_URL)
      .post("")
      .reply(200, { access_token: "token-reuse", expires_in: 3600 });

    const client = new UpsAuthClient({
      clientId: "id",
      clientSecret: "secret",
      oauthUrl: UPS_OAUTH_URL,
      expiryBufferMs: 60_000, // 1 min buffer
    });

    const token1 = await client.getAccessToken();
    const token2 = await client.getAccessToken();

    expect(token1).toBe("token-reuse");
    expect(token2).toBe("token-reuse");
    expect(scope.isDone()).toBe(true);
    expect(scope.pendingMocks()).toHaveLength(0);
  });

  it("refreshes when expired (past expiry buffer)", async () => {
    const scope1 = nock(UPS_OAUTH_URL)
      .post("")
      .reply(200, { access_token: "token-old", expires_in: 1 });
    const scope2 = nock(UPS_OAUTH_URL)
      .post("")
      .reply(200, { access_token: "token-new", expires_in: 3600 });

    const client = new UpsAuthClient({
      clientId: "id",
      clientSecret: "secret",
      oauthUrl: UPS_OAUTH_URL,
      expiryBufferMs: 500,
    });

    const token1 = await client.getAccessToken();
    expect(token1).toBe("token-old");
    expect(scope1.isDone()).toBe(true);

    await new Promise((r) => setTimeout(r, 600));

    const token2 = await client.getAccessToken();
    expect(token2).toBe("token-new");
    expect(scope2.isDone()).toBe(true);
  });

  it("throws structured CarrierError on 401 auth failure", async () => {
    nock(UPS_OAUTH_URL).post("").reply(401, { error: "invalid_client" });

    const client = new UpsAuthClient({
      clientId: "bad",
      clientSecret: "bad",
      oauthUrl: UPS_OAUTH_URL,
    });

    let err: CarrierError | null = null;
    try {
      await client.getAccessToken();
    } catch (e) {
      err = e as CarrierError;
    }
    expect(err).toBeInstanceOf(CarrierError);
    expect(err!.statusCode).toBe(401);
    expect(err!.carrier).toBe("ups");
    expect(err!.details?.upstreamMessage).toContain("credentials");
  });

  it("throws structured CarrierError on 403 auth failure", async () => {
    nock(UPS_OAUTH_URL).post("").reply(403, { error: "access_denied" });

    const client = new UpsAuthClient({
      clientId: "id",
      clientSecret: "secret",
      oauthUrl: UPS_OAUTH_URL,
    });

    let err: CarrierError | null = null;
    try {
      await client.getAccessToken();
    } catch (e) {
      err = e as CarrierError;
    }
    expect(err).toBeInstanceOf(CarrierError);
    expect(err!.statusCode).toBe(403);
    expect(err!.carrier).toBe("ups");
  });
});
