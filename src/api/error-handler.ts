import type { Request, Response, NextFunction } from "express";
import {
  ValidationError,
  CarrierError,
  ConfigError,
  DomainError,
  ErrorCode,
} from "../domain/errors/index.js";
import { logger } from "../core/logger/index.js";

/**
 * Maps domain errors to HTTP responses. Structured error shape includes:
 * code, message, carrier?, operation?, httpStatus?, details?
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ValidationError) {
    res.status(400).json({
      error: err.toJSON(),
    });
    return;
  }

  if (err instanceof CarrierError) {
    const status = resolveHttpStatus(err);
    res.status(status).json({
      error: err.toJSON(),
    });
    return;
  }

  if (err instanceof ConfigError) {
    logger.error("Config error (should not reach API)", { message: err.message });
    res.status(503).json({
      error: { code: ErrorCode.CONFIG_ERROR, message: "Service unavailable" },
    });
    return;
  }

  if (err instanceof DomainError) {
    res.status(err.statusCode ?? 500).json({
      error: { code: err.code, message: err.message },
    });
    return;
  }

  logger.error("Unhandled error", { err });
  res.status(500).json({
    error: {
      code: ErrorCode.INTERNAL_ERROR,
      message: "Internal server error",
    },
  });
}

function resolveHttpStatus(err: CarrierError): number {
  if (err.statusCode != null && err.statusCode >= 400 && err.statusCode < 600) {
    return err.statusCode;
  }
  switch (err.code) {
    case ErrorCode.NETWORK_TIMEOUT:
      return 504;
    case ErrorCode.RATE_LIMITED:
      return 429;
    case ErrorCode.AUTH_FAILED:
      return 401;
    case ErrorCode.BAD_REQUEST:
      return 400;
    case ErrorCode.MALFORMED_RESPONSE:
    case ErrorCode.UPSTREAM_ERROR:
    default:
      return 502;
  }
}
