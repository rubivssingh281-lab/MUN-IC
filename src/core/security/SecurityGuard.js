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

// Dependency Vulnerability Scanner
export function checkDependencyVulnerabilities() {
  // This would integrate with npm audit or Snyk in CI/CD
  // For now, returns a function that can be called in scripts
  return {
    runAudit: () => {
      console.log('[SECURITY] Running dependency vulnerability scan...');
      // In production: exec('npm audit', { cwd: process.cwd() });
      return { status: 'pending', message: 'Run `npm audit` in terminal' };
    },
    runFix: () => {
      console.log('[SECURITY] Running dependency fix...');
      // In production: exec('npm audit fix --audit-level=high', { cwd: process.cwd() });
      return { status: 'pending', message: 'Run `npm audit fix --audit-level=high` in terminal' };
    }
  };
}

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
  
  // Log rate limit events for monitoring
  if (count >= RATE_LIMIT_CONFIG.maxRequests) {
    console.warn(`[SECURITY] Rate limit exceeded for IP: ${ip}`);
  }
  
  next();
}

// Session Security Configuration
export const SESSION_CONFIG = {
  cookieOptions: {
    httpOnly: true,
    secure: true,
    sameSite: 'Strict',
    maxAge: 900000, // 15 minutes
  },
  tokenEntropy: 256, // bits
  tokenRotationInterval: 900000, // 15 minutes
};

// Logging & Monitoring Utility
export function logSecurityEvent(eventType, details, ip = null) {
  const timestamp = new Date().toISOString();
  const logEntry = {
    timestamp,
    eventType,
    details,
    ip,
    severity: 'warning'
  };
  
  console.warn(`[SECURITY] ${eventType}:`, logEntry);
  
  // In production, this would send to centralized logging service
  // Example: sendToCentralizedLogger(logEntry);
}

// CSP Violation Logger
export function logCSPViolation(violationDetails) {
  logSecurityEvent('CSP_VIOLATION', violationDetails);
}

// SSRF Attempt Logger
export function logSSRFAttempt(targetUrl, sourceIp) {
  logSecurityEvent('SSRF_ATTEMPT', { targetUrl, sourceIp });
}