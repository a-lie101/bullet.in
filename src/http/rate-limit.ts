import { rateLimit } from 'express-rate-limit';

// Limits how often one account can call a route, per minute: for routes that
// call an outside service or cost money. Mount it after requireAuth, because
// signed-out requests would all share one count. Counts are kept in memory and
// reset on restart, which is fine for a single process.
export function perAccountLimit(limit: number, message: string) {
  return rateLimit({
    windowMs: 60 * 1000,
    limit,
    keyGenerator: (req) => req.session.userId ?? 'signed-out',
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: message },
  });
}
