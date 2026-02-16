import type { Carrier } from "../carrier.interface.js";
import { UpsClient } from "./ups.client.js";
import { UpsAuthClient } from "./ups.auth-client.js";
import { createAuthenticatedHttpClient } from "../../core/http/authenticated-client.js";
import type { UpsClientConfig } from "./ups.client.js";

/**
 * Creates a Carrier implementation for UPS. Token lifecycle (acquisition, reuse, refresh)
 * is handled by UpsAuthClient; HTTP client auto-attaches Bearer. Callers never see tokens.
 */
export function createUpsCarrier(config: UpsClientConfig): Carrier {
  const authClient = new UpsAuthClient({
    clientId: config.clientId,
    clientSecret: config.clientSecret,
    oauthUrl: config.oauthUrl,
    expiryBufferMs: 60 * 1000,
  });
  const http = createAuthenticatedHttpClient(authClient, {
    baseURL: config.baseUrl,
    timeout: config.timeoutMs,
  });
  const client = new UpsClient(config, { http });
  return {
    id: "ups",
    supportedOperations: ["rate"],
    getRates: (req) => client.getRates(req),
  };
}
