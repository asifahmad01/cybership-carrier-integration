# Internal API

Callers use domain models only. Carrier-specific (e.g. UPS) shapes are never exposed.

## Domain Models

### Address

Used for origin and destination.

```ts
{
  addressLine1: string;   // 1-35 chars
  addressLine2?: string;  // max 35
  addressLine3?: string;  // max 35
  city: string;           // 1-30 chars
  stateProvinceCode?: string;
  postalCode: string;     // 1-9 chars, alphanumeric
  countryCode: string;    // 2-letter ISO (e.g. "US")
}
```

### Package

Dimensions and weight.

```ts
{
  length: number;         // positive, max 108
  width: number;
  height: number;
  dimensionUnit?: "IN" | "CM";  // default "IN"
  weight: number;         // positive, max 150
  weightUnit?: "LBS" | "KGS";   // default "LBS"
}
```

### RateRequest (input)

```ts
{
  origin: Address;
  destination: Address;
  packages: Package[];    // 1-50
  serviceLevel?: string;  // optional
}
```

### RateQuote

Single quote from a carrier.

```ts
{
  carrier: string;        // e.g. "ups"
  service: string;       // e.g. "Ground"
  totalCost: number;     // non-negative
  currency: string;      // 3-letter (e.g. "USD")
  deliveryEstimate?: {
    transitDays?: number;
    deliveryDate?: string;
  };
}
```

### RateResponse

```ts
{
  quotes: RateQuote[];
  requestedAt?: string;   // ISO datetime
  requestId?: string;
}
```

## Token Lifecycle (transparent to callers)

- **UpsAuthClient**: `getAccessToken()` caches in-memory, reuses when valid, refreshes before expiry (60s buffer).
- **HTTP client**: `createAuthenticatedHttpClient(tokenProvider)` auto-attaches `Authorization: Bearer <token>` to every request.
- **Auth failures** (401/403): Structured `CarrierError` with `details.upstreamMessage`.

## UPS Mapping (internal)

- **UpsRateRequestBuilder**: Maps `RateRequest` → UPS request body. Validates input domain before build; optionally validates built output with `UPSRateRequestSchema`.
- **UpsRateResponseMapper**: Maps UPS response → `RateResponse`. Validates payload with `UPSRateResponseSchema` (Zod) before mapping; callers receive normalized quotes.

## Validation (runtime)

- **Input domain**: `RateRequestSchema` validates before request build (CarrierService + UpsRateRequestBuilder).
- **Built UPS request**: Optional validation with `UPSRateRequestSchema` (config: `validateUpsRequest`).
- **UPS response**: `UPSRateResponseSchema` validates before mapping.

## Errors

### CarrierError (structured)

**Error codes:** `AUTH_FAILED`, `RATE_LIMITED`, `MALFORMED_RESPONSE`, `VALIDATION_ERROR`, `NETWORK_TIMEOUT`, `BAD_REQUEST`, `UPSTREAM_ERROR`

**Upstream mapping:**
- Timeout → `NETWORK_TIMEOUT` (504)
- 429 → `RATE_LIMITED`
- 400 → `BAD_REQUEST` (includes `fieldErrors` validation hints)
- 401/403 → `AUTH_FAILED`
- 500+ → `UPSTREAM_ERROR`
- Malformed JSON / schema fail → `MALFORMED_RESPONSE`

```ts
{
  code: ErrorCode;
  message: string;
  carrier?: string;    // e.g. "UPS"
  operation?: string;  // e.g. "RATE"
  httpStatus?: number;
  details?: {
    carrier?: string;
    operation?: string;
    httpStatus?: number;
    upstreamCode?: string;
    upstreamMessage?: string;
    fieldErrors?: Array<{ path: string; message: string }>;
    upstreamSnippet?: string;
  };
}
```

Use `err.toJSON()` for serialization (API responses, logging).

### ValidationError

```ts
{
  name: "ValidationError";
  code: "VALIDATION_ERROR";
  message: string;
  issues: Array<{ path: string; message: string }>;
}
```

## Usage

```ts
import { CarrierService } from "./src/index.js";

const service = new CarrierService();
const response = await service.getRates({
  origin: { addressLine1: "...", city: "...", postalCode: "...", countryCode: "US" },
  destination: { ... },
  packages: [{ length: 10, width: 8, height: 6, weight: 5 }],
});
// response.quotes: RateQuote[]
```

Callers never see UPS `RateResponse`, `RatedShipment`, etc.
