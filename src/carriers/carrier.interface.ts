import type { RateRequest } from "../domain/models/rate-request.js";
import type { RateResponse } from "../domain/models/rate-response.js";

/**
 * Carrier operations. Extensible: add new ops without refactoring existing carriers.
 * - rate: getRates (rate shopping)
 * - label: buyLabel (future)
 * - track: track (future)
 */
export type CarrierOperation = "rate" | "label" | "track";

/**
 * Carrier interface. Each carrier (UPS, FedEx, etc.) implements this.
 * Add FedEx = implement Carrier, register. No UPS changes.
 *
 * Future ops (buyLabel, track) extend the interface; carriers that support them
 * implement, others omit or throw. No refactor of existing rate-only code.
 */
export interface Carrier {
  readonly id: string;

  /** Rate shopping: fetch quotes for a shipment. */
  getRates(req: RateRequest): Promise<RateResponse>;

  /** Supported operations. Used by CarrierService for routing. */
  readonly supportedOperations: readonly CarrierOperation[];

  // Future (add without refactoring existing carriers):
  // buyLabel?(req: LabelRequest): Promise<LabelResponse>;
  // track?(req: TrackRequest): Promise<TrackResponse>;
}
