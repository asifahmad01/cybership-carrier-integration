/**
 * Structured error codes for carrier operations.
 */
export const ErrorCode = {
  AUTH_FAILED: "AUTH_FAILED",
  RATE_LIMITED: "RATE_LIMITED",
  MALFORMED_RESPONSE: "MALFORMED_RESPONSE",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  NETWORK_TIMEOUT: "NETWORK_TIMEOUT",
  BAD_REQUEST: "BAD_REQUEST",
  UPSTREAM_ERROR: "UPSTREAM_ERROR",
  CONFIG_ERROR: "CONFIG_ERROR",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

/**
 * Details for structured errors.
 */
export interface StructuredErrorDetails {
  carrier?: string;
  operation?: string;
  httpStatus?: number;
  upstreamCode?: string;
  upstreamMessage?: string;
  /** Field-level validation hints (e.g. for BAD_REQUEST) */
  fieldErrors?: Array<{ path: string; message: string }>;
  /** Truncated upstream response for debugging */
  upstreamSnippet?: string;
}

/**
 * Serializable error shape for API responses and logging.
 */
export interface StructuredErrorShape {
  code: ErrorCode;
  message: string;
  carrier?: string;
  operation?: string;
  httpStatus?: number;
  details?: StructuredErrorDetails;
}

/**
 * Base domain error.
 */
export class DomainError extends Error {
  readonly code: string;
  readonly statusCode?: number;

  constructor(message: string, code = "DOMAIN_ERROR", statusCode?: number) {
    super(message);
    this.name = "DomainError";
    this.code = code;
    this.statusCode = statusCode;
    Object.setPrototypeOf(this, DomainError.prototype);
  }
}

/**
 * Validation error when input fails schema checks.
 */
export class ValidationError extends DomainError {
  readonly issues: Array<{ path: string; message: string }>;
  readonly details?: StructuredErrorDetails;

  constructor(
    message: string,
    issues: Array<{ path: string; message: string }> = [],
    details?: StructuredErrorDetails
  ) {
    super(message, ErrorCode.VALIDATION_ERROR, 400);
    this.name = "ValidationError";
    this.issues = issues;
    this.details = details;
    Object.setPrototypeOf(this, ValidationError.prototype);
  }

  toJSON(): StructuredErrorShape & { issues: Array<{ path: string; message: string }> } {
    return {
      code: ErrorCode.VALIDATION_ERROR,
      message: this.message,
      httpStatus: 400,
      issues: this.issues,
      ...(this.details && { details: this.details }),
    };
  }
}

/**
 * Carrier API error. Maps upstream failures to structured codes.
 */
export class CarrierError extends DomainError {
  readonly carrier?: string;
  readonly operation?: string;
  readonly details?: StructuredErrorDetails;

  constructor(
    message: string,
    options: {
      code?: ErrorCode;
      carrier?: string;
      operation?: string;
      statusCode?: number;
      details?: StructuredErrorDetails;
    } = {}
  ) {
    const { code = "UPSTREAM_ERROR", carrier, operation, statusCode, details } = options;
    super(message, code, statusCode);
    this.name = "CarrierError";
    this.carrier = carrier;
    this.operation = operation;
    this.details = details;
    Object.setPrototypeOf(this, CarrierError.prototype);
  }

  toJSON(): StructuredErrorShape {
    return {
      code: this.code as ErrorCode,
      message: this.message,
      ...(this.carrier && { carrier: this.carrier.toUpperCase() }),
      ...(this.operation && { operation: this.operation }),
      ...(this.statusCode != null && { httpStatus: this.statusCode }),
      ...(this.details && { details: this.details }),
    };
  }
}

/**
 * Configuration error.
 */
/**
 * Creates CarrierError for malformed/schema-invalid responses.
 */
export function createMalformedResponseError(
  message: string,
  context: { carrier: string; operation: string },
  snippet?: string
): CarrierError {
  return new CarrierError(message, {
    code: ErrorCode.MALFORMED_RESPONSE,
    carrier: context.carrier,
    operation: context.operation,
    statusCode: 502,
    details: {
      carrier: context.carrier,
      operation: context.operation,
      httpStatus: 502,
      upstreamMessage: "Response shape did not match expected schema",
      upstreamSnippet: snippet,
    },
  });
}

export class ConfigError extends DomainError {
  constructor(message: string) {
    super(message, ErrorCode.CONFIG_ERROR);
    this.name = "ConfigError";
    Object.setPrototypeOf(this, ConfigError.prototype);
  }
}
