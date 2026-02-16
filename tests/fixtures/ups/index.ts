import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

function load(name: string): unknown {
  return JSON.parse(readFileSync(join(__dirname, `${name}.json`), "utf-8"));
}

export const oauthSuccess = () => load("oauth-success");
export const rateSuccess = () => load("rate-success");
export const rate400 = () => load("rate-400");
export const rate500 = () => load("rate-500");
export const rateMalformed = () => load("rate-malformed");
