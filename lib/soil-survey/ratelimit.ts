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
/**
 * The rate-limit bucket for an address. IPv4 is used as is (IPv4-mapped IPv6 is unwrapped
 * to it); IPv6 is cut to its /64, the block one household or server is normally given,
 * so rotating through addresses inside it does not reset the limit.
 */
export function ipBucket(ip: string): string | null {
  const v = ip.trim();
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(v);
  if (mapped && isIP(mapped[1]) === 4) return mapped[1];
  const kind = isIP(v);
  if (kind === 4) return v;
  if (kind !== 6) return null;
  const [head, tail = ""] = v.toLowerCase().split("::");
  const h = head ? head.split(":") : [];
  const t = tail ? tail.split(":") : [];
  const groups = v.includes("::") ? [...h, ...Array(8 - h.length - t.length).fill("0"), ...t] : h;
  if (groups.length !== 8 || groups.some((g) => g.includes("."))) return v.toLowerCase();
  return `${groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

export function clientKey(headers: Headers): string {
  const helm7 = ipBucket(String(headers.get("x-helm7-client-ip") || ""));
  if (helm7) return helm7;
  const xff = String(headers.get("x-forwarded-for") || "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  const last = xff.length ? ipBucket(xff[xff.length - 1]) : null;
  return last ?? "unknown";
}
