import axios, { type AxiosInstance } from "axios";

export interface AuthenticatedHttpOptions {
  baseURL?: string;
  timeout?: number;
  headers?: Record<string, string>;
}

export interface TokenProvider {
  getAccessToken(): Promise<string>;
}

/**
 * HTTP client that automatically attaches Authorization: Bearer &lt;token&gt; to every request.
 * Token lifecycle is handled by the provider (e.g. UpsAuthClient); callers never touch tokens.
 */
export function createAuthenticatedHttpClient(
  tokenProvider: TokenProvider,
  options: AuthenticatedHttpOptions = {}
): AxiosInstance {
  const { baseURL, timeout = 30_000, headers = {} } = options;
  const client = axios.create({
    baseURL,
    timeout,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });

  client.interceptors.request.use(async (config) => {
    const token = await tokenProvider.getAccessToken();
    config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  return client;
}
