import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";

const originalDist = process.env.FRONTEND_DIST;

afterEach(() => {
  if (originalDist === undefined) delete process.env.FRONTEND_DIST;
  else process.env.FRONTEND_DIST = originalDist;
});

describe("production frontend hosting", () => {
  it("serves the SPA shell and keeps API 404s as JSON", async () => {
    const dist = mkdtempSync(path.join(tmpdir(), "ttd-frontend-"));
    writeFileSync(path.join(dist, "index.html"), "<!doctype html><title>The Travel Diaries</title>");
    process.env.FRONTEND_DIST = dist;
    const app = createApp();

    const page = await request(app).get("/trips/kashmir-winter");
    expect(page.status).toBe(200);
    expect(page.text).toContain("The Travel Diaries");

    const missingApi = await request(app).get("/api/v1/does-not-exist");
    expect(missingApi.status).toBe(404);
    expect(missingApi.body.error.code).toBe("NOT_FOUND");
  });
});
