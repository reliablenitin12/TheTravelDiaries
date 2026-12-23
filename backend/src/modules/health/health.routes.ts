import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { redis } from "../../lib/redis.js";
import { ok } from "../../utils/apiResponse.js";

export const healthRouter = Router();

healthRouter.get("/health", (_req, res) => {
  return ok(res, { status: "ok", service: "the-travel-diaries-api" });
});

healthRouter.get("/ready", async (_req, res) => {
  const checks = {
    postgres: false,
    redis: false,
  };

  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.postgres = true;
  } catch {
    checks.postgres = false;
  }

  try {
    if (redis.status !== "ready") {
      await redis.connect();
    }
    checks.redis = (await redis.ping()) === "PONG";
  } catch {
    checks.redis = false;
  }

  const ready = checks.postgres && checks.redis;
  return res.status(ready ? 200 : 503).json({
    success: ready,
    data: { status: ready ? "ready" : "degraded", checks },
    error: ready ? null : { code: "NOT_READY", message: "One or more dependencies are unavailable" },
    meta: null,
  });
});
