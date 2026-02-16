type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

let currentLevel: LogLevel = "info";

export function setLogLevel(level: LogLevel): void {
  currentLevel = level;
}

function shouldLog(level: LogLevel): boolean {
  return LEVEL_ORDER[level] >= LEVEL_ORDER[currentLevel];
}

function format(level: LogLevel, msg: string, meta?: unknown): string {
  const timestamp = new Date().toISOString();
  const metaStr = meta !== undefined ? ` ${JSON.stringify(meta)}` : "";
  return `[${timestamp}] ${level.toUpperCase()} ${msg}${metaStr}`;
}

export const logger = {
  debug(msg: string, meta?: unknown): void {
    if (shouldLog("debug")) console.debug(format("debug", msg, meta));
  },
  info(msg: string, meta?: unknown): void {
    if (shouldLog("info")) console.info(format("info", msg, meta));
  },
  warn(msg: string, meta?: unknown): void {
    if (shouldLog("warn")) console.warn(format("warn", msg, meta));
  },
  error(msg: string, meta?: unknown): void {
    if (shouldLog("error")) console.error(format("error", msg, meta));
  },
};
