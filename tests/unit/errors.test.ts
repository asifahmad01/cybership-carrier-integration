import { describe, it, expect } from "vitest";
import {
  CarrierError,
  ValidationError,
  ConfigError,
  ErrorCode,
} from "@/domain/errors/index.js";

describe("CarrierError", () => {
  it("is structured with code, carrier, operation, and details", () => {
    const err = new CarrierError("Authentication failed", {
      code: ErrorCode.AUTH_FAILED,
      carrier: "ups",
      operation: "AUTH",
      statusCode: 401,
      details: {
        carrier: "ups",
        operation: "AUTH",
        httpStatus: 401,
        upstreamCode: "901",
        upstreamMessage: "Invalid credentials",
      },
    });
    expect(err.name).toBe("CarrierError");
    expect(err.code).toBe(ErrorCode.AUTH_FAILED);
    expect(err.carrier).toBe("ups");
    expect(err.operation).toBe("AUTH");
    expect(err.statusCode).toBe(401);
    expect(err.details?.upstreamCode).toBe("901");
  });

  it("toJSON returns structured shape (code, message, carrier, httpStatus)", () => {
    const err = new CarrierError("Rate limit exceeded", {
      code: ErrorCode.RATE_LIMITED,
      carrier: "ups",
      operation: "RATE",
      statusCode: 429,
    });
    const json = err.toJSON();
    expect(json).toMatchObject({
      code: ErrorCode.RATE_LIMITED,
      message: "Rate limit exceeded",
      carrier: "UPS",
      httpStatus: 429,
    });
  });
});

describe("ValidationError", () => {
  it("includes issues array", () => {
    const err = new ValidationError("Invalid input", [
      { path: "origin.city", message: "Required" },
    ]);
    expect(err.issues).toHaveLength(1);
    expect(err.issues[0]).toEqual({ path: "origin.city", message: "Required" });
  });
});
