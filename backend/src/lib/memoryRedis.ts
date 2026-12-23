type Entry = { value: string; expiresAt?: number };

export class MemoryRedis {
  status = "ready";
  private store = new Map<string, Entry>();

  async connect() {
    this.status = "ready";
  }

  async ping() {
    return "PONG";
  }

  async set(key: string, value: string, mode?: string, ttlSeconds?: number) {
    const expiresAt = mode === "EX" && ttlSeconds ? Date.now() + ttlSeconds * 1000 : undefined;
    this.store.set(key, { value, expiresAt });
    return "OK";
  }

  async get(key: string) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt && entry.expiresAt <= Date.now()) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  async del(key: string) {
    return this.store.delete(key) ? 1 : 0;
  }

  disconnect() {
    this.store.clear();
    this.status = "end";
  }
}
