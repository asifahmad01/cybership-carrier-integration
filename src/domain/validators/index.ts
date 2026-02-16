import type { ZodSchema } from "zod";
import { ValidationError } from "../errors/index.js";

/**
 * Validates input against a Zod schema and returns the parsed value.
 * Throws ValidationError with formatted issues on failure.
 */
export function validate<T>(schema: ZodSchema<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) {
    return result.data;
  }
  const issues = result.error.issues.map((issue) => ({
    path: issue.path.join(".") || "root",
    message: issue.message,
  }));
  throw new ValidationError(
    result.error.message,
    issues
  );
}

/**
 * Safe validation that returns a result object instead of throwing.
 */
export function validateSafe<T>(
  schema: ZodSchema<T>,
  input: unknown
): { success: true; data: T } | { success: false; error: ValidationError } {
  const result = schema.safeParse(input);
  if (result.success) {
    return { success: true, data: result.data };
  }
  const issues = result.error.issues.map((issue) => ({
    path: issue.path.join(".") || "root",
    message: issue.message,
  }));
  return {
    success: false,
    error: new ValidationError(result.error.message, issues),
  };
}
