import path from "node:path";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { ensureUploadsDir } from "./lib/uploads.js";
import { rateLimit } from "express-rate-limit";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { adminRouter } from "./modules/admin/admin.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { bookingsRouter } from "./modules/bookings/bookings.routes.js";
import { contentRouter } from "./modules/content/content.routes.js";
import { destinationsRouter } from "./modules/destinations/destinations.routes.js";
import { healthRouter } from "./modules/health/health.routes.js";
import { settingsRouter } from "./modules/settings/settings.routes.js";
import { tripsRouter } from "./modules/trips/trips.routes.js";
import { meRouter } from "./modules/me/me.routes.js";
import { wishlistRouter } from "./modules/wishlist/wishlist.routes.js";

export function createApp() {
  const app = express();

  const production = process.env.NODE_ENV === "production";
  app.use(
    helmet({
      contentSecurityPolicy: production
        ? {
            directives: {
              defaultSrc: ["'self'"],
              imgSrc: ["'self'", "data:", "https:", "blob:"],
              scriptSrc: ["'self'"],
              styleSrc: ["'self'", "'unsafe-inline'"],
              connectSrc: ["'self'"],
              fontSrc: ["'self'", "data:"],
              objectSrc: ["'none'"],
              upgradeInsecureRequests: [],
            },
          }
        : false,
    }),
  );
  app.use(
    cors({
      origin: env.FRONTEND_ORIGIN.split(",").map((origin) => origin.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "8mb" }));
  app.use(cookieParser());
  if (process.env.NODE_ENV === "production") {
    const tooManyRequests = {
      windowMs: 15 * 60 * 1000,
      standardHeaders: true,
      legacyHeaders: false,
      handler: (_req: express.Request, res: express.Response) => {
        res.status(429).json({
          success: false,
          data: null,
          error: { code: "RATE_LIMITED", message: "Too many attempts. Please wait a few minutes and try again." },
          meta: null,
        });
      },
    };
    const authAttemptLimit = rateLimit({ ...tooManyRequests, limit: 30 });
    app.use("/api/v1/auth/login", authAttemptLimit);
    app.use("/api/v1/auth/register", authAttemptLimit);
    app.use("/api/v1/auth/oauth/exchange", authAttemptLimit);
    app.use("/api/v1/enquiries", rateLimit({ ...tooManyRequests, limit: 20 }));
  }

  app.use("/api/v1", healthRouter);
  app.use("/api/v1", settingsRouter);
  app.use("/api/v1", destinationsRouter);
  app.use("/api/v1", tripsRouter);
  app.use("/api/v1", contentRouter);
  app.use("/api/v1", authRouter);
  app.use("/api/v1", bookingsRouter);
  app.use("/api/v1", wishlistRouter);
  app.use("/api/v1", meRouter);
  app.use("/api/v1", adminRouter);
  app.use("/uploads", express.static(ensureUploadsDir()));

  const frontendDist = process.env.FRONTEND_DIST;
  if (frontendDist) {
    app.use(express.static(frontendDist));
    app.use((req, res, next) => {
      if (req.path.startsWith("/api") || req.method !== "GET") {
        next();
        return;
      }
      res.sendFile(path.join(frontendDist, "index.html"));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
