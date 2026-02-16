/**
 * Public API. Callers never see carrier-specific (e.g. UPS) shapes.
 * Domain models and CarrierService only.
 */
export * from "./domain/index.js";
export * from "./service/carrier-service.js";
export { createHttpClient } from "./core/http/index.js";
export { loadConfig, type Config } from "./core/config/index.js";
export { logger, setLogLevel } from "./core/logger/index.js";
export { nowISO, parseISO } from "./core/time/index.js";
