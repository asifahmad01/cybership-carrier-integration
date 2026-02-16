import { validate } from "../domain/validators/index.js";
import {
  RateRequestSchema,
  type RateRequest,
  type RateResponse,
} from "../domain/models/index.js";
import type { Config } from "../core/config/index.js";
import { setLogLevel } from "../core/logger/index.js";
import { logger } from "../core/logger/index.js";
import type { Carrier } from "../carriers/carrier.interface.js";
import { createUpsCarrier } from "../carriers/ups/ups.carrier.js";
import { loadConfig } from "../core/config/index.js";

export interface CarrierServiceOptions {
  config?: Config;
  /** Carriers to use. If omitted, built from config (UPS; FedEx when configured). */
  carriers?: Carrier[];
}

/**
 * Routes requests to carrier implementations. Add FedEx = implement Carrier, pass to carriers.
 * No refactoring of UPS or rate logic.
 */
export class CarrierService {
  private readonly carriers: Carrier[];

  constructor(options: CarrierServiceOptions = {}) {
    const config = options.config ?? loadConfig();
    setLogLevel(config.logLevel);
    this.carriers =
      options.carriers ?? buildCarriersFromConfig(config);
  }

  /**
   * Rate shopping: validate input, call all carriers that support "rate", merge quotes.
   */
  async getRates(input: unknown): Promise<RateResponse> {
    const req = validate(RateRequestSchema, input) as RateRequest;
    const rateCarriers = this.carriers.filter((c) =>
      c.supportedOperations.includes("rate")
    );
    if (rateCarriers.length === 0) {
      return { quotes: [] };
    }

    const results = await Promise.allSettled(
      rateCarriers.map((carrier) => carrier.getRates(req))
    );
    const allQuotes: RateResponse["quotes"] = [];
    for (let i = 0; i < results.length; i++) {
      const r = results[i];
      const carrier = rateCarriers[i];
      if (r.status === "fulfilled") {
        allQuotes.push(...r.value.quotes);
      } else {
        logger.warn(`Carrier ${carrier.id} failed`, { error: r.reason });
      }
    }
    return { quotes: allQuotes };
  }
}

/**
 * Build carriers from config. Add FedEx here when FEDEX_* env vars are present.
 */
function buildCarriersFromConfig(config: Config): Carrier[] {
  const carriers: Carrier[] = [];
  carriers.push(
    createUpsCarrier({
      baseUrl: config.upsBaseUrl,
      oauthUrl: config.upsOauthUrl,
      clientId: config.upsClientId,
      clientSecret: config.upsClientSecret,
      timeoutMs: config.httpTimeoutMs,
    })
  );
  // Add FedEx when configured: carriers.push(createFedExCarrier(config));
  return carriers;
}
