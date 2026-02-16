import { CarrierError } from "./index.js";
import { ErrorCode } from "./index.js";
import type { StructuredErrorDetails } from "./index.js";

interface AxiosLikeError {
  message?: string;
  code?: string;
  response?: {
    status?: number;
    data?: unknown;
  };
}

/**
 * Maps upstream (axios) errors to structured CarrierError.
 */
export function mapUpstreamToCarrierError(
  err: unknown,
  context: { carrier: string; operation: string }
): CarrierError {
  const msg =
    err instanceof Error
      ? err.message
      : err && typeof err === "object" && "message" in err
        ? String((err as { message: unknown }).message)
        : "Unknown error";
  const obj = err && typeof err === "object" ? (err as AxiosLikeError) : null;
  const axiosErr = obj && "response" in obj ? obj : null;
  const status = axiosErr?.response?.status;
  const data = axiosErr?.response?.data;

  const details: StructuredErrorDetails = {
    carrier: context.carrier,
    operation: context.operation,
    httpStatus: status,
  };

  if (status === 429) {
    return new CarrierError("Rate limit exceeded", {
      code: ErrorCode.RATE_LIMITED,
      carrier: context.carrier,
      operation: context.operation,
      statusCode: 429,
      details: { ...details, upstreamMessage: "Too many requests" },
    });
  }

  if (status === 400) {
    const fieldErrors = extractFieldErrors(data);
    return new CarrierError("Invalid request", {
      code: ErrorCode.BAD_REQUEST,
      carrier: context.carrier,
      operation: context.operation,
      statusCode: 400,
      details: {
        ...details,
        fieldErrors: fieldErrors.length > 0 ? fieldErrors : undefined,
        upstreamMessage: fieldErrors.length > 0 ? undefined : extractUpstreamMessage(data),
        upstreamSnippet: truncateSnippet(data),
      },
    });
  }

  if (status === 401 || status === 403) {
    return new CarrierError("Authentication failed", {
      code: ErrorCode.AUTH_FAILED,
      carrier: context.carrier,
      operation: context.operation,
      statusCode: status,
      details: {
        ...details,
        upstreamMessage: status === 401 ? "Invalid or expired credentials" : "Access denied",
        upstreamSnippet: truncateSnippet(data),
      },
    });
  }

  if (status != null && status >= 500) {
    return new CarrierError("Upstream server error", {
      code: ErrorCode.UPSTREAM_ERROR,
      carrier: context.carrier,
      operation: context.operation,
      statusCode: status,
      details: {
        ...details,
        upstreamMessage: extractUpstreamMessage(data) ?? msg,
        upstreamSnippet: truncateSnippet(data),
      },
    });
  }

  const isTimeout =
    obj?.code === "ECONNABORTED" ||
    (typeof msg === "string" && /timeout|timed out/i.test(msg));

  if (isTimeout) {
    return new CarrierError("Request timed out", {
      code: ErrorCode.NETWORK_TIMEOUT,
      carrier: context.carrier,
      operation: context.operation,
      statusCode: 504,
      details: { ...details, upstreamMessage: "Connection or request timeout" },
    });
  }

  return new CarrierError(`Request failed: ${msg}`, {
    code: ErrorCode.UPSTREAM_ERROR,
    carrier: context.carrier,
    operation: context.operation,
    statusCode: status ?? 502,
    details: {
      ...details,
      upstreamMessage: extractUpstreamMessage(data) ?? msg,
      upstreamSnippet: truncateSnippet(data),
    },
  });
}

function extractFieldErrors(data: unknown): Array<{ path: string; message: string }> {
  if (!data || typeof data !== "object" || !("response" in data)) return [];
  const res = (data as { response?: { errors?: Array<{ code?: string; message?: string; location?: string }> } })
    .response;
  const errs = res?.errors;
  if (!Array.isArray(errs)) return [];
  return errs.map((e) => ({
    path: e.location ?? "request",
    message: e.message ?? e.code ?? "Validation error",
  }));
}

function extractUpstreamMessage(data: unknown): string | undefined {
  if (!data || typeof data !== "object") return undefined;
  if ("response" in data) {
    const res = (data as { response?: { errors?: Array<{ message?: string }> } }).response;
    const msg = res?.errors?.[0]?.message;
    if (typeof msg === "string") return msg;
  }
  if ("message" in data && typeof (data as { message: unknown }).message === "string") {
    return (data as { message: string }).message;
  }
  return undefined;
}

function truncateSnippet(data: unknown, maxLen = 200): string | undefined {
  if (data == null) return undefined;
  try {
    const s = typeof data === "string" ? data : JSON.stringify(data);
    return s.length > maxLen ? `${s.slice(0, maxLen)}...` : s;
  } catch {
    return undefined;
  }
}
