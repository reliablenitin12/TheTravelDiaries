import { describe, expect, it } from "vitest";
import { MemoryRedis } from "../lib/memoryRedis.js";

describe("MemoryRedis", () => {
  it("stores, expires, and deletes values", async () => {
    const redis = new MemoryRedis();
    await redis.connect();
    expect(await redis.ping()).toBe("PONG");
    expect(await redis.get("missing")).toBeNull();
    await redis.set("plain", "one");
    expect(await redis.get("plain")).toBe("one");
    await redis.set("ttl", "two", "EX", 60);
    expect(await redis.get("ttl")).toBe("two");
    expect(await redis.del("plain")).toBe(1);
    expect(await redis.del("plain")).toBe(0);
    await redis.set("gone", "x", "EX", -1);
    expect(await redis.get("gone")).toBeNull();
    redis.disconnect();
    expect(redis.status).toBe("end");
  });
});
