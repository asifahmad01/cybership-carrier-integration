import { z } from "zod";

const DIMENSION_UNIT = z.enum(["IN", "CM"]);
const WEIGHT_UNIT = z.enum(["LBS", "KGS"]);

/**
 * Package dimensions and weight schema.
 */
export const PackageSchema = z.object({
  length: z
    .number()
    .positive("Length must be positive")
    .max(108, "Length must be at most 108 inches"),
  width: z
    .number()
    .positive("Width must be positive")
    .max(108, "Width must be at most 108 inches"),
  height: z
    .number()
    .positive("Height must be positive")
    .max(108, "Height must be at most 108 inches"),
  dimensionUnit: DIMENSION_UNIT.default("IN"),
  weight: z
    .number()
    .positive("Weight must be positive")
    .max(150, "Weight must be at most 150 lbs"),
  weightUnit: WEIGHT_UNIT.default("LBS"),
});

export type Package = z.infer<typeof PackageSchema>;

export type DimensionUnit = z.infer<typeof DIMENSION_UNIT>;
export type WeightUnit = z.infer<typeof WEIGHT_UNIT>;
