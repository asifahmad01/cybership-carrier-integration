# Adding Carriers (e.g. FedEx)

## Pattern

1. **Carrier interface** – All carriers implement it. Operations are extensible (rate now; label/track later).
2. **Carrier implementation** – Each carrier lives in `src/carriers/<id>/` (e.g. `ups/`, `fedex/`).
3. **CarrierService** – Routes requests to registered carriers. Add a carrier = implement interface + register.

## Steps to Add FedEx

### 1. Implement Carrier

Create `src/carriers/fedex/fedex.carrier.ts`:

```ts
import type { Carrier } from "../carrier.interface.js";
import { FedExClient } from "./fedex.client.js";

export function createFedExCarrier(config: FedExConfig, deps: FedExDeps): Carrier {
  const client = new FedExClient(config, deps);
  return {
    id: "fedex",
    supportedOperations: ["rate"],
    getRates: (req) => client.getRates(req),
  };
}
```

### 2. Register in CarrierService

In `src/service/carrier-service.ts`, inside `buildCarriersFromConfig`:

```ts
if (config.fedexClientId) {
  carriers.push(createFedExCarrier(config, { http }));
}
```

### 3. Add config (optional)

Extend `Config` in `src/core/config/index.ts` for `FEDEX_*` env vars.

## What You Don’t Touch

- UPS implementation
- Carrier interface (unless adding a new operation)
- API routes, error handler, domain models
- Rate aggregation logic (CarrierService already merges quotes)

## Future Operations

To add `buyLabel` / `track`:

1. Extend `Carrier` interface with optional methods
2. Extend `CarrierOperation` type
3. Implement in each carrier that supports the operation
4. Add routing in CarrierService for the new operation

No refactor of existing `getRates` flow.
