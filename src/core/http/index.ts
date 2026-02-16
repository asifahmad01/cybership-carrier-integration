import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";

export { createAuthenticatedHttpClient } from "./authenticated-client.js";
export type { TokenProvider } from "./authenticated-client.js";

export interface HttpClientOptions {
  baseURL?: string;
  timeout?: number;
  headers?: Record<string, string>;
}

/**
 * Factory for creating configured HTTP clients.
 */
export function createHttpClient(options: HttpClientOptions = {}): AxiosInstance {
  const { baseURL, timeout = 30_000, headers = {} } = options;
  return axios.create({
    baseURL,
    timeout,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });
}

export type { AxiosInstance, AxiosRequestConfig };
