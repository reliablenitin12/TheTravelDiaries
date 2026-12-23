import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import { fail } from "../utils/apiResponse.js";

export type AuthUser = { id: string; email: string };

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
  if (!token) {
    return fail(res, 401, "UNAUTHENTICATED", "Please log in to continue");
  }

  try {
    req.user = jwt.verify(token, env.JWT_ACCESS_SECRET) as AuthUser;
    return next();
  } catch {
    return fail(res, 401, "UNAUTHENTICATED", "Session expired. Please log in again");
  }
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    void (async () => {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        include: { roles: { include: { role: true } } },
      });
      if (!user || user.status !== "ACTIVE" || !user.roles.some((item) => item.role.name === "SUPER_ADMIN")) {
        fail(res, 403, "FORBIDDEN", "Super Admin access is required");
        return;
      }
      next();
    })().catch(next);
  });
}

