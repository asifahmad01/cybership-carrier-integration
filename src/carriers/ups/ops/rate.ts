import type { UPSRateRequest } from "../schemas/rate-request.js";
import type { UPSRateResponse } from "../schemas/rate-response.js";

export interface RateOpParams {
  body: UPSRateRequest;
}

export type RateOpResult = UPSRateResponse;
