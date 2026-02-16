import { z } from "zod";
import { ConfigError } from "../../domain/errors/index.js";

const ConfigSchema = z.object({
  upsClientId: z.string().min(1, "UPS_CLIENT_ID is required"),
  upsClientSecret: z.string().min(1, "UPS_CLIENT_SECRET is required"),
  upsBaseUrl: z.string().url().default("https://onlinetools.ups.com/ship/v1"),
  upsOauthUrl: z
    .string()
    .url()
    .default("https://onlinetools.ups.com/security/v1/oauth/token"),
  httpTimeoutMs: z.coerce.number().positive().default(30_000),
  logLevel: z.enum(["debug", "info", "warn", "error"]).default("info"),
  port: z.coerce.number().int().positive().default(3000),
});

export type Config = z.infer<typeof ConfigSchema>;

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const raw = {
    upsClientId: env.UPS_CLIENT_ID,
    upsClientSecret: env.UPS_CLIENT_SECRET,
    upsBaseUrl: env.UPS_BASE_URL,
    upsOauthUrl: env.UPS_OAUTH_URL,
    httpTimeoutMs: env.HTTP_TIMEOUT_MS,
    logLevel: env.LOG_LEVEL,
    port: env.PORT,
  };
  const result = ConfigSchema.safeParse(raw);
  if (!result.success) {
    const msg = result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new ConfigError(`Invalid config: ${msg}`);
  }
  return result.data;
}
