import { env } from "../../config/env.js";

export const oauthProviders = ["google", "facebook", "instagram"] as const;
export type OAuthProvider = (typeof oauthProviders)[number];

export type OAuthProfile = {
  provider: OAuthProvider;
  providerId: string;
  email: string | null;
  fullName: string;
};

type ProviderConfig = {
  clientId: string;
  clientSecret: string;
};

export function isOAuthProvider(value: string): value is OAuthProvider {
  return oauthProviders.includes(value as OAuthProvider);
}

export function getProviderConfig(provider: OAuthProvider): ProviderConfig {
  if (provider === "google") {
    return {
      clientId: process.env.GOOGLE_CLIENT_ID ?? env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? env.GOOGLE_CLIENT_SECRET,
    };
  }
  if (provider === "facebook") {
    return {
      clientId: process.env.FACEBOOK_APP_ID ?? env.FACEBOOK_APP_ID,
      clientSecret: process.env.FACEBOOK_APP_SECRET ?? env.FACEBOOK_APP_SECRET,
    };
  }
  return {
    clientId: process.env.INSTAGRAM_APP_ID ?? env.INSTAGRAM_APP_ID,
    clientSecret: process.env.INSTAGRAM_APP_SECRET ?? env.INSTAGRAM_APP_SECRET,
  };
}

export function isProviderConfigured(provider: OAuthProvider) {
  const config = getProviderConfig(provider);
  return Boolean(config.clientId && config.clientSecret);
}

export function oauthCallbackUrl(provider: OAuthProvider) {
  const base = (process.env.API_PUBLIC_URL ?? env.API_PUBLIC_URL).replace(/\/$/, "");
  return `${base}/api/v1/auth/oauth/${provider}/callback`;
}

export function buildAuthorizeUrl(provider: OAuthProvider, state: string) {
  const { clientId } = getProviderConfig(provider);
  const redirectUri = oauthCallbackUrl(provider);
  if (provider === "google") {
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state,
      prompt: "select_account",
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }
  if (provider === "facebook") {
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "email,public_profile",
      state,
    });
    return `https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`;
  }
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "instagram_business_basic",
    state,
  });
  return `https://www.instagram.com/oauth/authorize?${params.toString()}`;
}

async function readJson(response: Response) {
  const payload = (await response.json()) as Record<string, unknown>;
  if (!response.ok) {
    throw new Error("OAUTH_PROVIDER_ERROR");
  }
  return payload;
}

export async function fetchOAuthProfile(provider: OAuthProvider, code: string): Promise<OAuthProfile> {
  const { clientId, clientSecret } = getProviderConfig(provider);
  const redirectUri = oauthCallbackUrl(provider);

  if (provider === "google") {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });
    const token = await readJson(tokenResponse);
    const profileResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${String(token.access_token ?? "")}` },
    });
    const profile = await readJson(profileResponse);
    const email = typeof profile.email === "string" ? profile.email : null;
    return {
      provider,
      providerId: String(profile.id ?? ""),
      email,
      fullName: String(profile.name ?? email ?? "Google traveller"),
    };
  }

  if (provider === "facebook") {
    const tokenParams = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      code,
    });
    const tokenResponse = await fetch(`https://graph.facebook.com/v21.0/oauth/access_token?${tokenParams.toString()}`);
    const token = await readJson(tokenResponse);
    const profileParams = new URLSearchParams({
      fields: "id,name,email",
      access_token: String(token.access_token ?? ""),
    });
    const profileResponse = await fetch(`https://graph.facebook.com/me?${profileParams.toString()}`);
    const profile = await readJson(profileResponse);
    const email = typeof profile.email === "string" ? profile.email : null;
    return {
      provider,
      providerId: String(profile.id ?? ""),
      email,
      fullName: String(profile.name ?? email ?? "Facebook traveller"),
    };
  }

  const tokenResponse = await fetch("https://api.instagram.com/oauth/access_token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
      code,
    }),
  });
  const tokenPayload = await readJson(tokenResponse);
  const nested = Array.isArray(tokenPayload.data) ? (tokenPayload.data[0] as Record<string, unknown> | undefined) : undefined;
  const accessToken = String(tokenPayload.access_token ?? nested?.access_token ?? "");
  const tokenUserId = String(tokenPayload.user_id ?? nested?.user_id ?? "");
  const profileResponse = await fetch(
    `https://graph.instagram.com/me?fields=user_id,username&access_token=${encodeURIComponent(accessToken)}`,
  );
  const profile = await readJson(profileResponse);
  const providerId = String(profile.user_id ?? profile.id ?? tokenUserId);
  const username = String(profile.username ?? "Instagram traveller");
  return {
    provider,
    providerId,
    email: null,
    fullName: username,
  };
}
