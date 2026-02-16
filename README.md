# Project1 – Carrier Rate API

Production-ready TypeScript project for carrier rate lookups with Zod validation and UPS integration. Callers use domain models only; carrier-specific shapes (e.g. UPS) are never exposed.

## Deliverables

- **Repo** – This codebase
- **README** – This file
- **.env.example** – Environment variable template (`cp .env.example .env` and fill in credentials)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│  Caller (API / SDK)                                                     │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│  CarrierService.getRates(input)                                         │
│  - Validates input (RateRequestSchema)                                  │
│  - Routes to all registered carriers                                    │
│  - Aggregates quotes → RateResponse                                     │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│  Carrier interface (extensible)                                         │
│  - id: string                                                           │
│  - supportedOperations: ("rate" | "label" | "track")[]                  │
│  - getRates(req: RateRequest): Promise<RateResponse>                    │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
        ┌───────────────────────────┼───────────────────────────┐
        ▼                           ▼                           ▼
┌───────────────┐         ┌───────────────┐         ┌───────────────┐
│  UPS Carrier  │         │ FedEx Carrier │         │  ...          │
│  (implemented)│         │ (placeholder) │         │               │
└───────────────┘         └───────────────┘         └───────────────┘
```

### Where UPS Plugs In

- **`createUpsCarrier(config)`** – Builds a `Carrier` implementation for UPS
- **`buildCarriersFromConfig()`** – Registers UPS (and later FedEx) with `CarrierService`
- **UPS internals** – `UpsAuthClient` (token lifecycle), `UpsRateRequestBuilder` (domain → UPS payload), `UpsRateResponseMapper` (UPS → domain), `UpsClient` (HTTP)

Callers never see UPS types. They use `RateRequest` and receive `RateResponse` (quotes with `carrier`, `service`, `totalCost`, etc.).

---

## Quick Start

```bash
cp .env.example .env
# Edit .env and add UPS_CLIENT_ID, UPS_CLIENT_SECRET

npm install
npm run build
npm start
```

Server runs at `http://localhost:3000` (or `PORT` from env).

---

## How to Run Tests

```bash
npm install
npm run test
```

Tests run without live UPS; HTTP is stubbed via [nock](https://github.com/nock/nock).

| Command | Description |
|---------|-------------|
| `npm run test` | Run all tests |
| `npm run test:watch` | Watch mode |
| `npm run test:coverage` | Coverage report |

### Test Layout

- **Unit** – Domain models, validators, `UpsAuthClient`, `UpsRateRequestBuilder`, `UpsRateResponseMapper`, error mapping
- **Integration** – E2E via `carrierService.getRates()`:
  - `rate-happy-path.test.ts` – Request built correctly, response parsed + normalized
  - `auth-lifecycle.test.ts` – Token: acquire → reuse → refresh on expiry
  - `error-matrix.test.ts` – 4xx, 5xx, malformed, timeout handling
- **API** – Express routes (health, rates, validation errors)

Fixtures live in `tests/fixtures/ups/` (oauth-success, rate-success, rate-400, rate-500, rate-malformed).

---

## Configuration (Env Vars)

Config is loaded from `process.env`. Use `.env` (via dotenv or your runtime) or export variables.

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `UPS_CLIENT_ID` | Yes | - | UPS API client ID |
| `UPS_CLIENT_SECRET` | Yes | - | UPS API client secret |
| `UPS_BASE_URL` | No | `https://onlinetools.ups.com/ship/v1` | UPS ship API base |
| `UPS_OAUTH_URL` | No | `https://onlinetools.ups.com/security/v1/oauth/token` | OAuth token endpoint |
| `HTTP_TIMEOUT_MS` | No | `30000` | HTTP timeout (ms) |
| `LOG_LEVEL` | No | `info` | `debug` \| `info` \| `warn` \| `error` |
| `PORT` | No | `3000` | Server port |

Copy `.env.example` to `.env` and fill in `UPS_CLIENT_ID` and `UPS_CLIENT_SECRET`. For sandbox, set `UPS_BASE_URL` and `UPS_OAUTH_URL` to UPS sandbox URLs.

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /health | Health check |
| POST | /rates | Get rate quotes (JSON body) |

### POST /rates

Request: `RateRequest` (origin, destination, packages)  
Response: `RateResponse` (quotes: carrier, service, totalCost, currency, deliveryEstimate)

See `docs/INTERNAL_API.md` for schemas and validation rules.

---

## Project Structure

```
src/
  domain/           # Models, errors, validators
  carriers/
    carrier.interface.ts
    ups/            # UPS implementation
    fedex/          # Placeholder
  core/             # HTTP, config, logger
  api/              # Express routes, error-handler
  service/          # CarrierService
  server.ts
tests/
  unit/
  integration/
  fixtures/ups/     # JSON fixtures
docs/
  INTERNAL_API.md
  ADDING_CARRIERS.md
```

---

## What I’d Improve With More Time

- **Token persistence** – Store tokens in Redis/DB with TTL; share across instances; avoid per-process refresh storms.
- **Retries / backoff** – Retry 5xx and timeouts with exponential backoff (e.g. `p-retry`).
- **Multi-package handling** – UPS supports multiple packages per request; expand tests and validation for complex shipments.
- **Circuit breaker** – Stop calling a carrier after repeated failures (e.g. `opossum`).
- **Observability** – Structured logging, traces (OpenTelemetry), and metrics (request count, latency, error rates).
- **Config validation at startup** – Fail fast if required env vars are missing.
- **Rate limiting** – Protect the API from abuse.
- **API docs** – OpenAPI/Swagger for `/rates`.
- **FedEx carrier** – Implement `Carrier` and register in `buildCarriersFromConfig`.

---

## Stack

- **Runtime:** Node.js 18+
- **Language:** TypeScript (ESM)
- **Validation:** Zod
- **HTTP:** Express, Axios
- **Tests:** Vitest, nock, supertest
