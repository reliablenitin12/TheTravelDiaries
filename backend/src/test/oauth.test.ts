import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";
import { prisma } from "../lib/prisma.js";
import { redis } from "../lib/redis.js";
import {
  buildAuthorizeUrl,
  fetchOAuthProfile,
  isOAuthProvider,
  isProviderConfigured,
  oauthCallbackUrl,
} from "../modules/auth/oauth.js";

const app = createApp();
const stamp = Date.now();

function jsonResponse(body: unknown, ok = true) {
  return {
    ok,
    json: async () => body,
  } as Response;
}

async function connectRedis() {
  if (redis.status !== "ready") {
    await redis.connect();
  }
}

describe("oauth helpers", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    delete process.env.FACEBOOK_APP_ID;
    delete process.env.FACEBOOK_APP_SECRET;
    delete process.env.INSTAGRAM_APP_ID;
    delete process.env.INSTAGRAM_APP_SECRET;
  });

  it("detects providers and builds authorize urls", () => {
    expect(isOAuthProvider("google")).toBe(true);
    expect(isOAuthProvider("twitter")).toBe(false);
    expect(isProviderConfigured("google")).toBe(false);
    process.env.GOOGLE_CLIENT_ID = "gid";
    process.env.GOOGLE_CLIENT_SECRET = "gsecret";
    process.env.FACEBOOK_APP_ID = "fid";
    process.env.FACEBOOK_APP_SECRET = "fsecret";
    process.env.INSTAGRAM_APP_ID = "iid";
    process.env.INSTAGRAM_APP_SECRET = "isecret";
    expect(isProviderConfigured("google")).toBe(true);
    expect(buildAuthorizeUrl("google", "state-1")).toContain("accounts.google.com");
    expect(buildAuthorizeUrl("facebook", "state-1")).toContain("facebook.com");
    expect(buildAuthorizeUrl("instagram", "state-1")).toContain("instagram.com");
    expect(oauthCallbackUrl("google")).toContain("/api/v1/auth/oauth/google/callback");
  });

  it("reads google, facebook, and instagram profiles", async () => {
    process.env.GOOGLE_CLIENT_ID = "gid";
    process.env.GOOGLE_CLIENT_SECRET = "gsecret";
    process.env.FACEBOOK_APP_ID = "fid";
    process.env.FACEBOOK_APP_SECRET = "fsecret";
    process.env.INSTAGRAM_APP_ID = "iid";
    process.env.INSTAGRAM_APP_SECRET = "isecret";

    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    fetchMock
      .mockResolvedValueOnce(jsonResponse({ access_token: "gtoken" }))
      .mockResolvedValueOnce(jsonResponse({ id: "g-1", email: "g@example.com", name: "Google User" }));
    await expect(fetchOAuthProfile("google", "code")).resolves.toMatchObject({
      providerId: "g-1",
      email: "g@example.com",
    });

    fetchMock
      .mockResolvedValueOnce(jsonResponse({ access_token: "ftoken" }))
      .mockResolvedValueOnce(jsonResponse({ id: "f-1", name: "Facebook User" }));
    await expect(fetchOAuthProfile("facebook", "code")).resolves.toMatchObject({
      providerId: "f-1",
      email: null,
      fullName: "Facebook User",
    });

    fetchMock
      .mockResolvedValueOnce(jsonResponse({ data: [{ access_token: "itoken", user_id: "i-1" }] }))
      .mockResolvedValueOnce(jsonResponse({ user_id: "i-1", username: "traveller.ig" }));
    await expect(fetchOAuthProfile("instagram", "code")).resolves.toMatchObject({
      providerId: "i-1",
      fullName: "traveller.ig",
    });

    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "bad" }, false));
    await expect(fetchOAuthProfile("google", "bad")).rejects.toThrow("OAUTH_PROVIDER_ERROR");
  });
});

describe("oauth routes", () => {
  afterEach(async () => {
    vi.unstubAllGlobals();
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    delete process.env.FACEBOOK_APP_ID;
    delete process.env.FACEBOOK_APP_SECRET;
    delete process.env.INSTAGRAM_APP_ID;
    delete process.env.INSTAGRAM_APP_SECRET;
    await prisma.user.deleteMany({
      where: {
        OR: [
          { email: { contains: `oauth.${stamp}` } },
          { email: { endsWith: "@oauth.invalid" } },
          { googleId: { startsWith: `g-${stamp}` } },
          { facebookId: { startsWith: `f-${stamp}` } },
          { instagramId: { startsWith: `i-${stamp}` } },
        ],
      },
    });
  });

  it("reports providers, rejects unknown providers, and redirects when unconfigured", async () => {
    const providers = await request(app).get("/api/v1/auth/providers");
    expect(providers.status).toBe(200);
    expect(providers.body.data.google).toBe(false);

    expect((await request(app).get("/api/v1/auth/oauth/twitter")).status).toBe(404);

    const start = await request(app).get("/api/v1/auth/oauth/google");
    expect(start.status).toBe(302);
    expect(start.headers.location).toContain("oauth=unavailable");

    const unknownCallback = await request(app).get("/api/v1/auth/oauth/twitter/callback");
    expect(unknownCallback.headers.location).toContain("oauth=unknown");

    const cancelled = await request(app).get("/api/v1/auth/oauth/google/callback").query({ error: "access_denied" });
    expect(cancelled.headers.location).toContain("oauth=cancelled");
  });

  it("starts configured providers and completes google, facebook, and instagram login", async () => {
    process.env.GOOGLE_CLIENT_ID = "gid";
    process.env.GOOGLE_CLIENT_SECRET = "gsecret";
    process.env.FACEBOOK_APP_ID = "fid";
    process.env.FACEBOOK_APP_SECRET = "fsecret";
    process.env.INSTAGRAM_APP_ID = "iid";
    process.env.INSTAGRAM_APP_SECRET = "isecret";
    await connectRedis();

    const start = await request(app).get("/api/v1/auth/oauth/google");
    expect(start.status).toBe(302);
    expect(start.headers.location).toContain("accounts.google.com");
    const googleState = new URL(start.headers.location).searchParams.get("state") ?? "";

    const invalidState = await request(app).get("/api/v1/auth/oauth/google/callback").query({ code: "abc", state: "missing" });
    expect(invalidState.headers.location).toContain("oauth=invalid_state");

    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ access_token: "gtoken" }))
      .mockResolvedValueOnce(jsonResponse({ id: `g-${stamp}-1`, email: `oauth.${stamp}@example.com`, name: "OAuth Traveller" }));

    const googleCallback = await request(app)
      .get("/api/v1/auth/oauth/google/callback")
      .query({ code: "google-code", state: googleState });
    expect(googleCallback.status).toBe(302);
    const loginCode = new URL(googleCallback.headers.location).searchParams.get("code") ?? "";
    expect(loginCode.length).toBeGreaterThan(16);

    const exchanged = await request(app).post("/api/v1/auth/oauth/exchange").send({ code: loginCode });
    expect(exchanged.status).toBe(200);
    expect(exchanged.body.data.user.email).toBe(`oauth.${stamp}@example.com`);
    expect((await request(app).post("/api/v1/auth/oauth/exchange").send({ code: loginCode })).status).toBe(401);
    expect((await request(app).post("/api/v1/auth/oauth/exchange").send({ code: "short" })).status).toBe(400);

    const googleAgainStart = await request(app).get("/api/v1/auth/oauth/google");
    const googleAgainState = new URL(googleAgainStart.headers.location).searchParams.get("state") ?? "";
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ access_token: "gtoken" }))
      .mockResolvedValueOnce(jsonResponse({ id: `g-${stamp}-1`, email: `oauth.${stamp}@example.com`, name: "OAuth Traveller" }));
    const googleAgain = await request(app)
      .get("/api/v1/auth/oauth/google/callback")
      .query({ code: "google-code", state: googleAgainState });
    expect(googleAgain.headers.location).toContain("/login/callback");

    const facebookStart = await request(app).get("/api/v1/auth/oauth/facebook");
    const facebookState = new URL(facebookStart.headers.location).searchParams.get("state") ?? "";
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ access_token: "ftoken" }))
      .mockResolvedValueOnce(jsonResponse({ id: `f-${stamp}-1`, name: "FB Traveller" }));
    const facebookCallback = await request(app)
      .get("/api/v1/auth/oauth/facebook/callback")
      .query({ code: "fb-code", state: facebookState });
    expect(facebookCallback.headers.location).toContain("/login/callback");

    const instagramStart = await request(app).get("/api/v1/auth/oauth/instagram");
    const instagramState = new URL(instagramStart.headers.location).searchParams.get("state") ?? "";
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ access_token: "itoken", user_id: `i-${stamp}-1` }))
      .mockResolvedValueOnce(jsonResponse({ id: `i-${stamp}-1`, username: "ig.traveller" }));
    const instagramCallback = await request(app)
      .get("/api/v1/auth/oauth/instagram/callback")
      .query({ code: "ig-code", state: instagramState });
    expect(instagramCallback.headers.location).toContain("/login/callback");
  });

  it("links an existing email account and blocks inactive social users", async () => {
    process.env.GOOGLE_CLIENT_ID = "gid";
    process.env.GOOGLE_CLIENT_SECRET = "gsecret";
    await connectRedis();

    const email = `oauth.${stamp}.link@example.com`;
    await prisma.user.create({ data: { email, fullName: "Existing Traveller", passwordHash: "hash" } });

    const start = await request(app).get("/api/v1/auth/oauth/google");
    const state = new URL(start.headers.location).searchParams.get("state") ?? "";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ access_token: "gtoken" }))
      .mockResolvedValueOnce(jsonResponse({ id: `g-${stamp}-link`, email, name: "Existing Traveller" }));
    const linked = await request(app).get("/api/v1/auth/oauth/google/callback").query({ code: "google-code", state });
    expect(linked.headers.location).toContain("/login/callback");
    const user = await prisma.user.findUnique({ where: { email } });
    expect(user?.googleId).toBe(`g-${stamp}-link`);

    await prisma.user.update({ where: { email }, data: { status: "BLOCKED" } });
    const blockedStart = await request(app).get("/api/v1/auth/oauth/google");
    const blockedState = new URL(blockedStart.headers.location).searchParams.get("state") ?? "";
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ access_token: "gtoken" }))
      .mockResolvedValueOnce(jsonResponse({ id: `g-${stamp}-link`, email, name: "Existing Traveller" }));
    const blocked = await request(app)
      .get("/api/v1/auth/oauth/google/callback")
      .query({ code: "google-code", state: blockedState });
    expect(blocked.headers.location).toContain("oauth=blocked");

    const failStart = await request(app).get("/api/v1/auth/oauth/google");
    const failState = new URL(failStart.headers.location).searchParams.get("state") ?? "";
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "nope" }, false));
    const failed = await request(app).get("/api/v1/auth/oauth/google/callback").query({ code: "bad", state: failState });
    expect(failed.headers.location).toContain("oauth=failed");

    const missingIdStart = await request(app).get("/api/v1/auth/oauth/google");
    const missingIdState = new URL(missingIdStart.headers.location).searchParams.get("state") ?? "";
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ access_token: "gtoken" }))
      .mockResolvedValueOnce(jsonResponse({ email: `oauth.${stamp}.noid@example.com` }));
    const missingId = await request(app)
      .get("/api/v1/auth/oauth/google/callback")
      .query({ code: "google-code", state: missingIdState });
    expect(missingId.status).toBe(500);
  });

  it("rejects a corrupted one-time login payload", async () => {
    await connectRedis();
    await redis.set("oauth:login:corrupted-login-code-value", JSON.stringify({ token: "" }), "EX", 30);
    const response = await request(app).post("/api/v1/auth/oauth/exchange").send({ code: "corrupted-login-code-value" });
    expect(response.status).toBe(401);
  });
});
