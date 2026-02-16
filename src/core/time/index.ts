/**
 * Returns current ISO 8601 datetime string.
 */
export function nowISO(): string {
  return new Date().toISOString();
}

/**
 * Parses ISO datetime string to Date.
 */
export function parseISO(s: string): Date {
  return new Date(s);
}
