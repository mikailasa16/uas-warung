import { env } from '../config/env.js';

/**
 * Pembatas percobaan request sederhana berbasis IP (in-memory) untuk mencegah brute-force login.
 */
export function createRateLimiter({ windowMs = 5 * 60 * 1000, max = 10, message = 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.' } = {}) {
  const hits = new Map();

  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now >= entry.resetAt) hits.delete(key);
    }
  }, windowMs);
  cleanup.unref();

  return (req, res, next) => {
    if (env.NODE_ENV === 'test') return next();

    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const current = hits.get(key);

    if (!current || now >= current.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    current.count += 1;
    if (current.count > max) {
      const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
      res.set('Retry-After', String(retryAfterSec));
      return res.status(429).json({ success: false, message });
    }

    return next();
  };
}

export const loginRateLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 10,
  message: 'Terlalu banyak percobaan login. Silakan tunggu 5 menit sebelum mencoba lagi.',
});
