import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { fail } from "../utils/apiResponse.js";

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return fail(res, 400, "VALIDATION_ERROR", "Request validation failed", err.flatten());
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
    return fail(res, 409, "CONFLICT", "A record with these details already exists");
  }

  console.error(err);
  return fail(res, 500, "INTERNAL_ERROR", "Something went wrong");
}

export function notFoundHandler(_req: Request, res: Response) {
  return fail(res, 404, "NOT_FOUND", "Route not found");
}
