// A small in-memory cache: entries expire after ttlMs and the oldest go first once max is reached.
// Nothing is written to disk. Ported from soilnote (src/ttl-cache.js).
export interface TtlCache<V> {
  get(k: string): V | undefined;
  set(k: string, v: V): void;
  has(k: string): boolean;
  readonly size: number;
}

export function createTtlCache<V>({ ttlMs, max, clock = Date.now }: { ttlMs: number; max: number; clock?: () => number }): TtlCache<V> {
  const m = new Map<string, { v: V; at: number }>();
  return {
    get(k) {
      const e = m.get(k);
      if (!e) return undefined;
      if (clock() - e.at >= ttlMs) {
        m.delete(k);
        return undefined;
      }
      return e.v;
    },
    set(k, v) {
      if (m.has(k)) m.delete(k);
      while (m.size >= max) m.delete(m.keys().next().value as string);
      m.set(k, { v, at: clock() });
    },
    has(k) {
      return this.get(k) !== undefined;
    },
    get size() {
      return m.size;
    },
  };
}

/** A per-minute allowance for calls to a public service, so one burst of visitors cannot hammer it. */
export function perMinute(n: number, clock: () => number = Date.now): () => boolean {
  let start = 0;
  let used = 0;
  return () => {
    const t = clock();
    if (t - start >= 60000) {
      start = t;
      used = 0;
    }
    return used++ < n;
  };
}
