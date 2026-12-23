import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const backend = path.join(root, "backend");
const frontend = path.join(root, "frontend");
const backendEntry = path.join(backend, "dist", "server.js");
const frontendIndex = path.join(frontend, "dist", "index.html");

process.env.npm_config_cache ??= "/tmp/npm-cache";
process.env.npm_config_update_notifier = "false";

function bin(name) {
  return path.join(root, "node_modules", ".bin", name);
}

function run(command, args, cwd = root) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    env: process.env,
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = `file:${path.join(backend, "prisma", "preview.db")}`;
}

if (!process.env.JWT_ACCESS_SECRET) {
  process.env.JWT_ACCESS_SECRET = "preview-access-secret-change-me";
}
if (!process.env.JWT_REFRESH_SECRET) {
  process.env.JWT_REFRESH_SECRET = "preview-refresh-secret-change-me";
}
if (!process.env.REDIS_URL) {
  process.env.REDIS_URL = "memory";
}
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = "production";
}
if (!process.env.SEED_ADMIN_PASSWORD) {
  process.env.SEED_ADMIN_PASSWORD = "ChangeMeNow!23";
}
if (!process.env.FRONTEND_DIST) {
  process.env.FRONTEND_DIST = path.join(frontend, "dist");
}
if (!process.env.UPLOAD_DIR) {
  process.env.UPLOAD_DIR = path.join(root, "uploads");
}
fs.mkdirSync(process.env.UPLOAD_DIR, { recursive: true });
if (!process.env.FRONTEND_ORIGIN) {
  process.env.FRONTEND_ORIGIN = "https://av02hss6ef.preview.c39.airoapp.ai";
}

if (!fs.existsSync(backendEntry)) {
  run(bin("tsc"), ["-p", "tsconfig.json"], backend);
}
if (!fs.existsSync(frontendIndex)) {
  run(bin("vite"), ["build"], frontend);
}

run(bin("prisma"), ["generate"], backend);
run(bin("prisma"), ["db", "push", "--skip-generate"], backend);
run(bin("tsx"), ["prisma/seed.ts"], backend);
await import(backendEntry);
