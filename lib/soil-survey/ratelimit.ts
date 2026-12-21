// Fixed-window limiter, ported from soilnote (src/ratelimit.js).
// Only expired windows are evicted. If the key map is still full, NEW keys are refused (fail closed), so a flood
// of fresh keys cannot reset an active visitor's window. A global per-minute cap backs it up, and only requests
// that pass their own per-key check count toward it, so one visitor over its limit cannot lock everyone out.
import { isIP } from "node:net";

export interface Limiter {
  (key: string, now?: number): { ok: boolean; remaining: number; retryAfterS: number };
  readonly limit: number;
}

export function createLimiter({ limit = 20, windowMs = 10 * 60 * 1000, maxKeys = 5000, globalPerMinute = 600 } = {}): Limiter {
  const hits = new Map<string, { start: number; n: number }>();
  let gStart = 0;
  let gN = 0;
  const allow = (key: string, now = Date.now()) => {
    if (now - gStart >= 60000) {
      gStart = now;
      gN = 0;
    }
    const e = hits.get(key);
    const live = e && now - e.start < windowMs;
    if (live && e.n >= limit) {
      e.n++;
      return { ok: false, remaining: 0, retryAfterS: Math.ceil((e.start + windowMs - now) / 1000) };
    }
    if (gN >= globalPerMinute) return { ok: false, remaining: 0, retryAfterS: Math.ceil((gStart + 60000 - now) / 1000) };
    if (!e && hits.size >= maxKeys) {
      for (const [k, v] of hits) if (now - v.start >= windowMs) hits.delete(k);
      if (hits.size >= maxKeys) return { ok: false, remaining: 0, retryAfterS: 60 };
    }
    gN++;
    if (live) e.n++;
    else hits.set(key, { start: now, n: 1 });
    const used = hits.get(key)!.n;
    return { ok: true, remaining: Math.max(0, limit - used), retryAfterS: 0 };
  };
  return Object.assign(allow, { limit });
}

/**
 * Which address keys a request. Slopeify runs behind the Helm7 edge, which overwrites X-Helm7-Client-Ip with the
 * real visitor address on every request, so it is preferred when it is a valid IP. Otherwise the rightmost
 * X-Forwarded-For entry (the one the last proxy appended), otherwise one shared bucket.
 */
export function clientKey(headers: Headers): string {
  const helm7 = String(headers.get("x-helm7-client-ip") || "").trim();
  if (helm7 && isIP(helm7)) return helm7;
  const xff = String(headers.get("x-forwarded-for") || "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  const last = xff[xff.length - 1];
  if (last && isIP(last)) return last;
  return "unknown";
}
