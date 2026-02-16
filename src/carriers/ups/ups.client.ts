import type { AxiosInstance } from "axios";
import { CarrierError } from "../../domain/errors/index.js";
import { mapUpstreamToCarrierError } from "../../domain/errors/upstream-mapper.js";
import { UpsRateRequestBuilder } from "./ups.rate-request-builder.js";
import { UpsRateResponseMapper } from "./ups.rate-response-mapper.js";
import type { RateRequest } from "../../domain/models/index.js";
import type { RateResponse } from "../../domain/models/index.js";

const CONTEXT = { carrier: "ups", operation: "RATE" };

export interface UpsClientConfig {
  baseUrl: string;
  clientId: string;
  clientSecret: string;
  oauthUrl: string;
  timeoutMs: number;
  /** Validate built UPS request before send. Default false. */
  validateUpsRequest?: boolean;
}

export interface UpsClientDeps {
  /** HTTP client that auto-attaches Authorization: Bearer (token from UpsAuthClient). */
  http: AxiosInstance;
}

export class UpsClient {
  private readonly requestBuilder: UpsRateRequestBuilder;
  private readonly responseMapper: UpsRateResponseMapper;

  constructor(
    private readonly config: UpsClientConfig,
    private readonly deps: UpsClientDeps
  ) {
    this.requestBuilder = new UpsRateRequestBuilder({
      validateOutput: config.validateUpsRequest ?? false,
    });
    this.responseMapper = new UpsRateResponseMapper();
  }

  async getRates(req: RateRequest): Promise<RateResponse> {
    const body = this.requestBuilder.build(req);
    const url = `${this.config.baseUrl.replace(/\/$/, "")}/Rate`;

    try {
      const res = await this.deps.http.post<unknown>(url, body, {
        timeout: this.config.timeoutMs,
      });

      return this.responseMapper.map(res.data);
    } catch (err: unknown) {
      if (err instanceof CarrierError) throw err;
      throw mapUpstreamToCarrierError(err, CONTEXT);
    }
  }
}
