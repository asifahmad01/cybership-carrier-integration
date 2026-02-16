import { describe, it, expect } from "vitest";
import { mapUpstreamToCarrierError } from "@/domain/errors/upstream-mapper.js";
import { ErrorCode } from "@/domain/errors/index.js";

const CONTEXT = { carrier: "ups", operation: "RATE" };

describe("mapUpstreamToCarrierError", () => {
  it("maps 429 to RATE_LIMITED", () => {
    const err = mapUpstreamToCarrierError(
      { response: { status: 429, data: {} }, message: "Rate limit" },
      CONTEXT
    );
    expect(err.code).toBe(ErrorCode.RATE_LIMITED);
    expect(err.statusCode).toBe(429);
  });

  it("maps 400 to BAD_REQUEST with field errors", () => {
    const err = mapUpstreamToCarrierError(
      {
        response: {
          status: 400,
          data: {
            response: {
              errors: [
                { code: "X", message: "Invalid postal code", location: "ShipTo.PostalCode" },
              ],
            },
          },
        },
        message: "Bad request",
      },
      CONTEXT
    );
    expect(err.code).toBe(ErrorCode.BAD_REQUEST);
    expect(err.statusCode).toBe(400);
    expect(err.details?.fieldErrors).toHaveLength(1);
    expect(err.details?.fieldErrors?.[0]).toMatchObject({
      path: "ShipTo.PostalCode",
      message: "Invalid postal code",
    });
  });

  it("maps 401/403 to AUTH_FAILED (handled in auth-client, but mapper covers other paths)", () => {
    const err401 = mapUpstreamToCarrierError(
      { response: { status: 401 }, message: "Unauthorized" },
      CONTEXT
    );
    expect(err401.code).toBe(ErrorCode.AUTH_FAILED);

    const err403 = mapUpstreamToCarrierError(
      { response: { status: 403 }, message: "Forbidden" },
      CONTEXT
    );
    expect(err403.code).toBe(ErrorCode.AUTH_FAILED);
  });

  it("maps 500+ to UPSTREAM_ERROR", () => {
    const err = mapUpstreamToCarrierError(
      { response: { status: 503, data: { message: "Service unavailable" } }, message: "Error" },
      CONTEXT
    );
    expect(err.code).toBe(ErrorCode.UPSTREAM_ERROR);
    expect(err.statusCode).toBe(503);
  });

  it("maps ECONNABORTED/timeout to NETWORK_TIMEOUT", () => {
    const err = mapUpstreamToCarrierError(
      { code: "ECONNABORTED", message: "timeout of 5000ms exceeded" },
      CONTEXT
    );
    expect(err.code).toBe(ErrorCode.NETWORK_TIMEOUT);
    expect(err.statusCode).toBe(504);
  });

  it("includes carrier and operation in details", () => {
    const err = mapUpstreamToCarrierError(
      { response: { status: 429 } },
      { carrier: "fedex", operation: "LABEL" }
    );
    expect(err.carrier).toBe("fedex");
    expect(err.operation).toBe("LABEL");
    expect(err.toJSON().carrier).toBe("FEDEX");
  });
});
