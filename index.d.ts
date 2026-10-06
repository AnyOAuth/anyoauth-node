export type Provider = "google" | "github";
export type RedirectUri = string;
export type TokenRequest = { "grant_type": "authorization_code"; "client_id": string; "client_secret": string; "code": string; "redirect_uri": RedirectUri; "code_verifier": string };
export type TokenResponse = { "access_token": string; "token_type": "Bearer"; "expires_in": 900; "scope": "profile" };
export type Profile = { "subject": string; "provider": Provider; "providerSubject": string; "name": string | null; "username": string | null; "email": string | null; "emailVerified": boolean; "avatarUrl": string | null };
export type ProviderStatus = { "id": Provider; "configured": boolean; "enabled": boolean; "available": boolean };
export type ProviderStatuses = Array<ProviderStatus>;
export type ApiError = { "error": string; "message"?: string };
export type Transaction = { "state": string; "codeVerifier": string; "codeChallenge": string; "createdAt": number; "expiresAt": number };
export interface ModelMap { Provider: Provider; RedirectUri: RedirectUri; TokenRequest: TokenRequest; TokenResponse: TokenResponse; Profile: Profile; ProviderStatus: ProviderStatus; ProviderStatuses: ProviderStatuses; ApiError: ApiError; Transaction: Transaction }
export function validateSchema<N extends keyof ModelMap>(name: N, value: unknown): ModelMap[N];
export interface ExchangeParameters { code: string; codeVerifier: string; redirectUri: string }
export interface AuthorizationParameters { provider: Provider; redirectUri: string; state: string; codeChallenge: string }
export interface CallbackParameters { callbackUrl: string; redirectUri: string; state: string; expiresAt: number }
export class SDKError extends Error { readonly status: number; readonly code: string; constructor(status?: number, code?: string, message?: string) }
export class AnyOAuth {
  constructor(options: {clientId: string; clientSecret?: string; baseUrl?: string; timeoutMs?: number});
  pkceChallenge(params: {codeVerifier: string}): Promise<string>;
  createTransaction(): Promise<Transaction>;
  authorizationUrl(params: AuthorizationParameters): string;
  validateCallback(params: CallbackParameters): {state: string; code: string} | {state: string; error: string};
  exchangeCode(params: ExchangeParameters): Promise<TokenResponse>;
  profile(params: { accessToken: string }): Promise<Profile>;
  revoke(params: { accessToken: string }): Promise<void>;
  providers(): Promise<ProviderStatuses>;
}
export { AnyOAuth as Client };
