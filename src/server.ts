import express from "express";
import { loadConfig } from "./core/config/index.js";
import { setLogLevel } from "./core/logger/index.js";
import { CarrierService } from "./service/carrier-service.js";
import { registerRoutes } from "./api/routes.js";
import { errorHandler } from "./api/error-handler.js";

const app = express();
app.use(express.json({ limit: "64kb" }));

let config: ReturnType<typeof loadConfig>;
try {
  config = loadConfig();
} catch (err) {
  console.error("Failed to load config:", err);
  process.exit(1);
}

setLogLevel(config.logLevel);
const service = new CarrierService({ config });
registerRoutes(app, service);
app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`Server listening on http://localhost:${config.port}`);
});
