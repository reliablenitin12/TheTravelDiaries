import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export function uploadsDir() {
  if (process.env.UPLOAD_DIR) return path.resolve(process.env.UPLOAD_DIR);
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..", "uploads");
}

export function ensureUploadsDir() {
  const dir = uploadsDir();
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function decodeImagePayload(data: string) {
  const trimmed = data.trim();
  const comma = trimmed.indexOf(",");
  const base64 = trimmed.startsWith("data:") && comma >= 0 ? trimmed.slice(comma + 1) : trimmed;
  return Buffer.from(base64, "base64");
}

export function saveUploadedImage(mimeType: string, data: string) {
  const ext = MIME_EXT[mimeType];
  if (!ext) {
    throw Object.assign(new Error("Upload a JPG, PNG, WEBP, or GIF image"), { status: 400, code: "INVALID_IMAGE" });
  }
  const buffer = decodeImagePayload(data);
  if (!buffer.length) {
    throw Object.assign(new Error("The image file was empty"), { status: 400, code: "INVALID_IMAGE" });
  }
  if (buffer.length > 4 * 1024 * 1024) {
    throw Object.assign(new Error("Images must be 4 MB or smaller"), { status: 400, code: "IMAGE_TOO_LARGE" });
  }
  const dir = ensureUploadsDir();
  const filename = `${Date.now()}-${randomUUID()}.${ext}`;
  fs.writeFileSync(path.join(dir, filename), buffer);
  return { url: `/uploads/${filename}`, bytes: buffer.length, mimeType, filename };
}
