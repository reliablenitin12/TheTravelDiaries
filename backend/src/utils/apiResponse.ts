import type { Response } from "express";

type Meta = Record<string, unknown>;

export function ok<T>(res: Response, data: T, meta?: Meta, status = 200) {
  return res.status(status).json({
    success: true,
    data,
    error: null,
    meta: meta ?? null,
  });
}

export function fail(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown,
) {
  return res.status(status).json({
    success: false,
    data: null,
    error: { code, message, details: details ?? null },
    meta: null,
  });
}
