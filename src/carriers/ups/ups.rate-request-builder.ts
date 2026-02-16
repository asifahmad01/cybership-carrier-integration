import { validate } from "../../domain/validators/index.js";
import { RateRequestSchema } from "../../domain/models/rate-request.js";
import type { RateRequest } from "../../domain/models/index.js";
import { UPSRateRequestSchema } from "./schemas/rate-request.js";
import type { UPSRateRequest } from "./schemas/rate-request.js";

export interface UpsRateRequestBuilderOptions {
  /** Validate built UPS payload. Default false. */
  validateOutput?: boolean;
}

/**
 * Maps domain RateRequest → UPS API request body.
 * Validates input domain before build; optionally validates output.
 */
export class UpsRateRequestBuilder {
  constructor(private readonly options: UpsRateRequestBuilderOptions = {}) {}

  /**
   * Builds UPS rate request payload from domain RateRequest.
   * Validates input; optionally validates built output.
   */
  build(input: unknown): UPSRateRequest {
    const req = validate(RateRequestSchema, input) as RateRequest;
    const payload = this.buildPayload(req);
    if (this.options.validateOutput) {
      return validate(UPSRateRequestSchema, payload) as UPSRateRequest;
    }
    return payload;
  }

  private buildPayload(req: RateRequest): UPSRateRequest {
    return {
      RateRequest: {
        Request: { RequestOption: "Shop" },
        Shipment: {
          Shipper: { Address: this.addressToUps(req.origin) },
          ShipTo: { Address: this.addressToUps(req.destination) },
          Package: req.packages.map((p) => this.packageToUps(p)),
        },
      },
    };
  }

  private addressToUps(address: RateRequest["origin"]): {
    AddressLine?: string[];
    City: string;
    StateProvinceCode?: string;
    PostalCode: string;
    CountryCode: string;
  } {
    const lines = [address.addressLine1, address.addressLine2, address.addressLine3].filter(
      Boolean
    ) as string[];
    return {
      ...(lines.length > 0 && { AddressLine: lines }),
      City: address.city,
      ...(address.stateProvinceCode && { StateProvinceCode: address.stateProvinceCode }),
      PostalCode: address.postalCode,
      CountryCode: address.countryCode,
    };
  }

  private packageToUps(pkg: RateRequest["packages"][number]) {
    return {
      Dimensions: {
        Length: String(pkg.length),
        Width: String(pkg.width),
        Height: String(pkg.height),
        Unit: { Code: pkg.dimensionUnit },
      },
      PackageWeight: {
        Weight: String(pkg.weight),
        Unit: { Code: pkg.weightUnit },
      },
    };
  }
}
