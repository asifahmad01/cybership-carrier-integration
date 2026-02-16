import { describe, it, expect } from "vitest";
import { z } from "zod";
import { validate, validateSafe } from "@/domain/validators/index.js";
import { ValidationError } from "@/domain/errors/index.js";

describe("validate", () => {
  const schema = z.object({
    name: z.string().min(1),
    count: z.number().positive(),
  });

  it("returns parsed data on success", () => {
    const result = validate(schema, { name: "foo", count: 5 });
    expect(result).toEqual({ name: "foo", count: 5 });
  });

  it("throws ValidationError on failure", () => {
    expect(() => validate(schema, { name: "", count: 5 })).toThrow(ValidationError);
    expect(() => validate(schema, { name: "x", count: -1 })).toThrow(ValidationError);
  });

  it("includes path and message in issues", () => {
    try {
      validate(schema, { name: "x", count: -1 });
    } catch (e) {
      expect(e).toBeInstanceOf(ValidationError);
      expect((e as ValidationError).issues).toHaveLength(1);
      expect((e as ValidationError).issues[0].path).toBe("count");
    }
  });
});

describe("validateSafe", () => {
  const schema = z.object({ value: z.number() });

  it("returns { success: true, data } on success", () => {
    const result = validateSafe(schema, { value: 42 });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toEqual({ value: 42 });
  });

  it("returns { success: false, error } on failure", () => {
    const result = validateSafe(schema, { value: "not a number" });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).toBeInstanceOf(ValidationError);
  });
});
