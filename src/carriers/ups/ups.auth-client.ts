import type { AxiosInstance } from "axios";
import axios from "axios";
import { CarrierError, ErrorCode } from "../../domain/errors/index.js";
import { mapUpstreamToCarrierError } from "../../domain/errors/upstream-mapper.js";
import { logger } from "../../core/logger/index.js";
import { upsGetToken } from "./ups.auth.js";

export interface UpsAuthClientConfig {
  clientId: string;
  clientSecret: string;
  oauthUrl: string;
  /** Refresh token this many ms before expiry. Default 60s. */
  expiryBufferMs?: number;
}

export interface UpsAuthClientDeps {
  /** HTTP client for OAuth call. Uses Basic auth; no Bearer. Default: axios.create() */
  http?: AxiosInstance;
}

const CONTEXT = { carrier: "ups", operation: "AUTH" };

/**
 * Token lifecycle transparent to callers. Caches in-memory, reuses when valid,
 * refreshes before expiry. Callers never handle tokens directly.
 */
export class UpsAuthClient {
  private token: string | null = null;
  private tokenExpiry = 0;
  private readonly http: AxiosInstance;

  constructor(
    private readonly config: UpsAuthClientConfig,
    deps: UpsAuthClientDeps = {}
  ) {
    this.http = deps.http ?? axios.create();
  }

  /**
   * Returns a valid access token. Acquires on first call, reuses if cached and valid,
   * refreshes when expired or within expiry buffer.
   */
  async getAccessToken(): Promise<string> {
    const now = Date.now();
    const buffer = this.config.expiryBufferMs ?? 60 * 1000; // 1 min default

    if (this.token && this.tokenExpiry > now + buffer) {
      logger.debug("Reusing cached UPS token");
      return this.token;
    }

    return this.refreshToken();
  }

  private async refreshToken(): Promise<string> {
    logger.debug("Acquiring UPS OAuth token");
    try {
      const result = await upsGetToken(
        this.http,
        this.config.clientId,
        this.config.clientSecret,
        this.config.oauthUrl
      );
      const now = Date.now();
      this.token = result.accessToken;
      this.tokenExpiry = now + result.expiresIn * 1000;
      return result.accessToken;
    } catch (err: unknown) {
      const status = err && typeof err === "object" && "response" in err
        ? (err as { response?: { status?: number } }).response?.status
        : undefined;

      if (status === 401 || status === 403) {
        throw new CarrierError("Authentication failed", {
          code: ErrorCode.AUTH_FAILED,
          carrier: "ups",
          operation: "AUTH",
          statusCode: status,
          details: {
            carrier: "ups",
            operation: "AUTH",
            httpStatus: status,
            upstreamMessage: status === 401 ? "Invalid or expired credentials" : "Access denied",
          },
        });
      }

      throw mapUpstreamToCarrierError(err, CONTEXT);
    }
  }
}
