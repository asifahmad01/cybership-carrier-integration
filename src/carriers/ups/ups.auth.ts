import type { AxiosInstance } from "axios";

export interface UpsAuthResult {
  accessToken: string;
  expiresIn: number;
}

/**
 * Obtains OAuth2 bearer token from UPS.
 */
export async function upsGetToken(
  http: AxiosInstance,
  clientId: string,
  clientSecret: string,
  oauthUrl: string
): Promise<UpsAuthResult> {
  const response = await http.post<{ access_token: string; expires_in: number }>(
    "",
    new URLSearchParams({ grant_type: "client_credentials" }),
    {
      baseURL: oauthUrl,
      auth: {
        username: clientId,
        password: clientSecret,
      },
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
    }
  );
  return {
    accessToken: response.data.access_token,
    expiresIn: response.data.expires_in,
  };
}
