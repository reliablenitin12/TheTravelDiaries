import { Router } from "express";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { env } from "../../config/env.js";
import { prisma } from "../../lib/prisma.js";
import { redis } from "../../lib/redis.js";
import { requireAuth } from "../../middleware/auth.js";
import { fail, ok } from "../../utils/apiResponse.js";
import {
  buildAuthorizeUrl,
  fetchOAuthProfile,
  isOAuthProvider,
  isProviderConfigured,
  type OAuthProfile,
} from "./oauth.js";

export const authRouter = Router();

const credentials = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2).optional(),
  phone: z.string().min(10).optional(),
});

function sign(user: { id: string; email: string }) {
  return jwt.sign({ id: user.id, email: user.email }, env.JWT_ACCESS_SECRET, { expiresIn: "7d" });
}

async function sessionUser(user: { id: string; email: string; fullName: string }) {
  const roles = await prisma.userRole.findMany({
    where: { userId: user.id },
    include: { role: true },
  });
  return { id: user.id, email: user.email, fullName: user.fullName, roles: roles.map((item) => item.role.name) };
}

function frontendLoginUrl(params: Record<string, string>) {
  const url = new URL(params.code ? "/login/callback" : "/login", env.FRONTEND_ORIGIN);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return url.toString();
}

async function ensureRedis() {
  if (redis.status !== "ready") {
    await redis.connect();
  }
}

function providerWhere(provider: OAuthProfile["provider"], providerId: string) {
  if (provider === "google") return { googleId: providerId };
  if (provider === "facebook") return { facebookId: providerId };
  return { instagramId: providerId };
}

function providerData(provider: OAuthProfile["provider"], providerId: string) {
  if (provider === "google") return { googleId: providerId };
  if (provider === "facebook") return { facebookId: providerId };
  return { instagramId: providerId };
}

async function upsertOAuthUser(profile: OAuthProfile) {
  if (!profile.providerId) {
    throw Object.assign(new Error("OAuth profile is missing an id"), { status: 502 });
  }
  const existingByProvider = await prisma.user.findUnique({
    where: providerWhere(profile.provider, profile.providerId),
  });
  if (existingByProvider) return existingByProvider;

  const email = profile.email?.toLowerCase() ?? `${profile.provider}.${profile.providerId}@oauth.invalid`;
  const existingByEmail = await prisma.user.findUnique({ where: { email } });
  if (existingByEmail) {
    return prisma.user.update({
      where: { id: existingByEmail.id },
      data: {
        ...providerData(profile.provider, profile.providerId),
        emailVerifiedAt: existingByEmail.emailVerifiedAt ?? new Date(),
      },
    });
  }

  return prisma.user.create({
    data: {
      email,
      fullName: profile.fullName.slice(0, 80) || "Traveller",
      ...providerData(profile.provider, profile.providerId),
      emailVerifiedAt: profile.email ? new Date() : null,
    },
  });
}

authRouter.post("/auth/register", async (req, res, next) => {
  try {
    const body = credentials.parse(req.body);
    if (!body.fullName) {
      return fail(res, 400, "VALIDATION_ERROR", "Full name is required");
    }
    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) {
      return fail(res, 409, "EMAIL_TAKEN", "An account with this email already exists");
    }
    if (body.phone) {
      const phoneTaken = await prisma.user.findUnique({ where: { phone: body.phone } });
      if (phoneTaken) {
        return fail(res, 409, "PHONE_TAKEN", "An account with this mobile number already exists");
      }
    }
    const user = await prisma.user.create({
      data: {
        email: body.email,
        phone: body.phone || undefined,
        fullName: body.fullName,
        passwordHash: await argon2.hash(body.password),
      },
    });
    return ok(res, { token: sign(user), user: await sessionUser(user) }, undefined, 201);
  } catch (error) {
    next(error);
  }
});

authRouter.post("/auth/login", async (req, res, next) => {
  try {
    const body = credentials.pick({ email: true, password: true }).parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user?.passwordHash || !(await argon2.verify(user.passwordHash, body.password))) {
      return fail(res, 401, "INVALID_CREDENTIALS", "Email or password is incorrect");
    }
    if (user.status !== "ACTIVE") {
      return fail(res, 403, "ACCOUNT_BLOCKED", "This account cannot sign in");
    }
    return ok(res, { token: sign(user), user: await sessionUser(user) });
  } catch (error) {
    next(error);
  }
});

authRouter.get("/auth/providers", (_req, res) => {
  return ok(res, {
    google: isProviderConfigured("google"),
    facebook: isProviderConfigured("facebook"),
    instagram: isProviderConfigured("instagram"),
  });
});

authRouter.get("/auth/oauth/:provider", async (req, res, next) => {
  try {
    const provider = String(req.params.provider);
    if (!isOAuthProvider(provider)) {
      return fail(res, 404, "OAUTH_PROVIDER_UNKNOWN", "This login provider is not supported");
    }
    if (!isProviderConfigured(provider)) {
      return res.redirect(frontendLoginUrl({ oauth: "unavailable", provider }));
    }
    await ensureRedis();
    const state = randomBytes(24).toString("hex");
    await redis.set(`oauth:state:${state}`, provider, "EX", 600);
    return res.redirect(buildAuthorizeUrl(provider, state));
  } catch (error) {
    next(error);
  }
});

authRouter.get("/auth/oauth/:provider/callback", async (req, res, next) => {
  try {
    const provider = String(req.params.provider);
    if (!isOAuthProvider(provider)) {
      return res.redirect(frontendLoginUrl({ oauth: "unknown" }));
    }
    const error = typeof req.query.error === "string" ? req.query.error : "";
    const code = typeof req.query.code === "string" ? req.query.code : "";
    const state = typeof req.query.state === "string" ? req.query.state : "";
    if (error || !code || !state) {
      return res.redirect(frontendLoginUrl({ oauth: "cancelled", provider }));
    }

    await ensureRedis();
    const stored = await redis.get(`oauth:state:${state}`);
    await redis.del(`oauth:state:${state}`);
    if (stored !== provider) {
      return res.redirect(frontendLoginUrl({ oauth: "invalid_state", provider }));
    }

    const profile = await fetchOAuthProfile(provider, code);
    const user = await upsertOAuthUser(profile);
    if (user.status !== "ACTIVE") {
      return res.redirect(frontendLoginUrl({ oauth: "blocked", provider }));
    }

    const loginCode = randomBytes(24).toString("hex");
    await redis.set(
      `oauth:login:${loginCode}`,
      JSON.stringify({ token: sign(user), user: await sessionUser(user) }),
      "EX",
      60,
    );
    return res.redirect(frontendLoginUrl({ code: loginCode }));
  } catch (error) {
    if (error instanceof Error && error.message === "OAUTH_PROVIDER_ERROR") {
      return res.redirect(frontendLoginUrl({ oauth: "failed", provider: String(req.params.provider) }));
    }
    next(error);
  }
});

authRouter.post("/auth/oauth/exchange", async (req, res, next) => {
  try {
    const { code } = z.object({ code: z.string().min(16) }).parse(req.body);
    await ensureRedis();
    const raw = await redis.get(`oauth:login:${code}`);
    await redis.del(`oauth:login:${code}`);
    if (!raw) {
      return fail(res, 401, "OAUTH_CODE_INVALID", "This social login expired. Please try again");
    }
    const payload = JSON.parse(raw) as { token?: string; user?: { id: string; email: string; fullName: string } };
    if (!payload.token || !payload.user) {
      return fail(res, 401, "OAUTH_CODE_INVALID", "This social login expired. Please try again");
    }
    return ok(res, { token: payload.token, user: payload.user });
  } catch (error) {
    next(error);
  }
});

authRouter.get("/auth/me", requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { id: true, email: true, fullName: true, phone: true },
    });
    if (!user) return fail(res, 404, "USER_NOT_FOUND", "Account not found");
    return ok(res, await sessionUser(user));
  } catch (error) {
    next(error);
  }
});
