import dotenv from "dotenv";
import { afterAll } from "vitest";

dotenv.config({ path: "../.env" });
dotenv.config();
process.env.NODE_ENV = "test";

const currentUrl = process.env.DATABASE_URL ?? "";
if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
} else if (currentUrl.includes("/travel_diaries") && !currentUrl.includes("/travel_diaries_test")) {
  process.env.DATABASE_URL = currentUrl.replace("/travel_diaries", "/travel_diaries_test");
}

afterAll(async () => {
  const teardown = (await import("./globalTeardown.js")).default;
  await teardown();
});
