import { Redis } from "ioredis";
import { env } from "../config/env.js";
import { MemoryRedis } from "./memoryRedis.js";

export const redis: Redis | MemoryRedis =
  env.REDIS_URL === "memory"
    ? new MemoryRedis()
    : new Redis(env.REDIS_URL, {
        maxRetriesPerRequest: 1,
        lazyConnect: true,
      });
