# FedEx Carrier (placeholder)

To add FedEx:

1. Implement `Carrier` (see `../carrier.interface.ts`)
2. Create `fedex.client.ts` (API calls, auth, mapping)
3. Create `fedex.carrier.ts`: `createFedExCarrier(config, deps): Carrier`
4. In `../service/carrier-service.ts`, add to `buildCarriersFromConfig`:
   ```ts
   if (config.fedexClientId) {
     carriers.push(createFedExCarrier(config, { http }));
   }
   ```

No changes to UPS, CarrierService routing logic, or API layer.
