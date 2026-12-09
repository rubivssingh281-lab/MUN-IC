// CSP Nonce Validation
export function validateNonce(nonce) {
  if (!nonce) return false;
  // Validate nonce format (32 hex characters)
  return /^[0-9a-f]{32}$/.test(nonce);
}

// Rate Limiting Configuration
export const RATE_LIMIT_CONFIG = {
  windowMs: 60000, // 1 minute
  maxRequests: 10, // 10 requests per minute
  cooldownMs: 5000, // 5 second cooldown after limit exceeded
};

// Rate Limiting Middleware
export function rateLimitMiddleware(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress;
  const now = Date.now();
  const requestCounts = req.rateLimitCounts || {};
  
  if (!requestCounts[ip]) {
    requestCounts[ip] = { count: 0, lastRequest: 0 };
  }
  
  const count = requestCounts[ip].count;
  const lastRequest = requestCounts[ip].lastRequest;
  
  if (now - lastRequest < RATE_LIMIT_CONFIG.cooldownMs) {
    return res.status(429).json({ error: 'Too many requests', retryAfter: Math.ceil((RATE_LIMIT_CONFIG.cooldownMs - (now - lastRequest)) / 1000) });
  }
  
  if (count >= RATE_LIMIT_CONFIG.maxRequests) {
    return res.status(429).json({ error: 'Rate limit exceeded', retryAfter: Math.ceil(RATE_LIMIT_CONFIG.cooldownMs / 1000) });
  }
  
  requestCounts[ip].count = count + 1;
  requestCounts[ip].lastRequest = now;
  req.rateLimitCounts = requestCounts;
  
  next();
}