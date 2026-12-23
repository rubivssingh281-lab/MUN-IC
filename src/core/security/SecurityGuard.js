/**
 * SecurityGuard Utility Module
 * SAARTHI Model United Nations 2026
 *
 * Centralizes OWASP-aligned client-side defensive primitives:
 * - Contextual HTML entity escaping
 * - Token & CSS identifier allowlisting
 * - URL scheme & SSRF-host validation
 * - CSPRNG reference code & nonce generation (crypto.getRandomValues)
 * - Strict registration payload validation & submission rate-limiting
 * - Security session/rate-limit policy configs & structured logging
 */

export const ALLOWED_TRACKS = Object.freeze(['individual', 'school', 'eb', 'rapporteur']);
export const ALLOWED_COMMITTEES = Object.freeze([
    'UNGA',
    'WHO',
    'AIPPM',
    'UNCSW',
    'UNHRC',
    'MAHABHARATA',
    'NATO'
]);
export const ALLOWED_DAIS_ROLES = Object.freeze(['Chairperson', 'Vice-Chairperson', 'Director']);
export const ALLOWED_PRESS_ROLES = Object.freeze(['Journalist', 'Photojournalist', 'Caricaturist']);

const SAFE_TOKEN_RE = /^[a-zA-Z0-9_-]{1,64}$/;
const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
const PHONE_DIGITS_RE = /^\+?[0-9\s()-]{7,20}$/;
const PRIVATE_OR_LOCAL_HOST_RE = /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|169\.254\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\]|::1|0\.0\.0\.0)$/i;

const REFERENCE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Contextually escape untrusted text for safe HTML body or attribute insertion.
 * @param {*} value
 * @returns {string}
 */
export function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/`/g, '&#96;');
}

/**
 * Restrict dynamic CSS class / identifier tokens to safe ASCII characters.
 * @param {string} token
 * @param {string} fallback
 * @returns {string}
 */
export function sanitizeToken(token, fallback = '') {
    const candidate = String(token ?? '').trim();
    return SAFE_TOKEN_RE.test(candidate) ? candidate : fallback;
}

/**
 * Sanitize an optional guest/delegation greeting label from URL parameters (?guest=...).
 * Allows only safe display characters and caps length to prevent UI spoofing or control-char injection.
 * @param {*} raw
 * @param {number} maxLen
 * @returns {string}
 */
export function sanitizeGuestLabel(raw, maxLen = 40) {
    const cleaned = String(raw ?? '')
        .replace(/[^a-zA-Z0-9\s.,'&-]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, maxLen);
    return cleaned.length >= 2 ? cleaned : '';
}

/**
 * Validate a value against an explicit frozen allowlist.
 * @param {string} value
 * @param {readonly string[]} allowlist
 * @param {string|null} fallback
 * @returns {string|null}
 */
export function pickAllowed(value, allowlist, fallback = null) {
    const candidate = String(value ?? '').trim();
    return allowlist.includes(candidate) ? candidate : fallback;
}

/**
 * Validate relative local asset paths (assets/*) or relative page links without dangerous schemes.
 * Blocks javascript:, data:, vbscript:, protocol-relative //, and traversal outside allowed paths.
 * @param {string} url
 * @param {string} fallback
 * @returns {string}
 */
export function sanitizeLocalHref(url, fallback = '#') {
    const raw = String(url ?? '').trim();
    if (!raw) return fallback;
    if (raw.startsWith('#')) {
        return /^#[a-zA-Z0-9_-]+$/.test(raw) ? raw : fallback;
    }
    if (raw.startsWith('//') || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)) {
        return fallback;
    }
    const prefixMatch = raw.match(/^((?:\.\.\/){0,2}(?:\.\/)?)(assets|pages)\/(.+)$/);
    if (!prefixMatch) return fallback;

    const segments = prefixMatch[3].split('/');
    const allSegmentsSafe = segments.every(
        (seg) => /^[a-zA-Z0-9_.-]+$/.test(seg) && seg !== '.' && seg !== '..' && !seg.includes('..')
    );
    return allSegmentsSafe ? raw : fallback;
}

/**
 * Validate optional external HTTPS URLs while blocking non-HTTPS schemes and internal/loopback hosts.
 * @param {string} rawUrl
 * @returns {{ valid: boolean, normalized: string }}
 */
export function validateExternalHttpsUrl(rawUrl) {
    const trimmed = String(rawUrl ?? '').trim();
    if (!trimmed) return { valid: true, normalized: '' };

    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== 'https:') {
            return { valid: false, normalized: '' };
        }
        if (PRIVATE_OR_LOCAL_HOST_RE.test(parsed.hostname) || parsed.hostname.endsWith('.local')) {
            return { valid: false, normalized: '' };
        }
        if (parsed.username || parsed.password) {
            return { valid: false, normalized: '' };
        }
        return { valid: true, normalized: parsed.toString() };
    } catch {
        return { valid: false, normalized: '' };
    }
}

/**
 * Generate a cryptographically random reference ID (40 bits of CSPRNG entropy).
 * Uses Web Crypto API instead of non-cryptographic pseudo-random generators.
 * @param {string} prefix
 * @returns {string}
 */
export function generateSecureReferenceId(prefix = 'SMUN-2026') {
    const cryptoObj = globalThis.crypto;
    if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
        throw new Error('Cryptographically secure random generator is unavailable.');
    }

    const bytes = new Uint8Array(8);
    cryptoObj.getRandomValues(bytes);
    let suffix = '';
    for (let i = 0; i < bytes.length; i++) {
        suffix += REFERENCE_ALPHABET[bytes[i] & 31];
    }
    return `${sanitizeToken(prefix, 'SMUN-2026')}-${suffix}`;
}

/**
 * Validate and normalize registration payload before creating provisional receipts.
 * @param {Object} raw
 * @returns {{ ok: boolean, error?: string, data?: Object }}
 */
export function validateRegistrationPayload(raw) {
    const fullName = String(raw?.fullName ?? '').trim();
    const email = String(raw?.email ?? '').trim();
    const phone = String(raw?.phone ?? '').trim();
    const institution = String(raw?.institution ?? '').trim();
    const track = pickAllowed(raw?.track, ALLOWED_TRACKS);
    const committee = pickAllowed(raw?.committee, ALLOWED_COMMITTEES);
    const portfolio = String(raw?.portfolio ?? '').trim();

    if (fullName.length < 2 || fullName.length > 100) {
        return { ok: false, error: 'Please enter a valid full name (2-100 characters).' };
    }
    if (email.length > 150 || !EMAIL_RE.test(email)) {
        return { ok: false, error: 'Please provide a valid email address.' };
    }
    const digitCount = phone.replace(/\D/g, '').length;
    if (!PHONE_DIGITS_RE.test(phone) || digitCount < 7 || digitCount > 15) {
        return { ok: false, error: 'Please enter a valid contact number (7-15 digits).' };
    }
    if (institution.length < 2 || institution.length > 150) {
        return { ok: false, error: 'Please enter a valid institution name (2-150 characters).' };
    }
    if (!track) {
        return { ok: false, error: 'Invalid application track selected.' };
    }
    if (!committee) {
        return { ok: false, error: 'Please choose a valid committee.' };
    }
    if (portfolio.length > 120) {
        return { ok: false, error: 'Portfolio preference must be under 120 characters.' };
    }

    if (track === 'school') {
        const advisorName = String(raw?.advisorName ?? '').trim();
        const contingentRaw = String(raw?.contingentSize ?? '').trim();
        if (advisorName.length > 100) {
            return { ok: false, error: 'Advisor name must be under 100 characters.' };
        }
        if (contingentRaw) {
            const size = Number(contingentRaw);
            if (!/^\d+$/.test(contingentRaw) || !Number.isInteger(size) || size < 3 || size > 100) {
                return { ok: false, error: 'Contingent size must be between 3 and 100 delegates.' };
            }
        }
    }

    if (track === 'eb') {
        const ebRole = pickAllowed(raw?.ebRole, ALLOWED_DAIS_ROLES, 'Chairperson');
        const ebExp = String(raw?.ebExperience ?? '').trim();
        if (!ebRole || ebExp.length > 180) {
            return { ok: false, error: 'Please check your Executive Board role and experience fields.' };
        }
    }

    if (track === 'rapporteur') {
        const pressRole = pickAllowed(raw?.pressRole, ALLOWED_PRESS_ROLES, 'Journalist');
        const urlCheck = validateExternalHttpsUrl(raw?.pressPortfolio);
        if (!pressRole || !urlCheck.valid) {
            return { ok: false, error: 'Portfolio link must be a valid public HTTPS URL (https://...).' };
        }
    }

    return {
        ok: true,
        data: {
            fullName,
            email,
            phone,
            institution,
            track,
            committee,
            portfolio: portfolio || 'Open Allocation'
        }
    };
}

/**
 * Simple client-side submission cooldown guard against rapid repeated submissions.
 * @param {number} cooldownMs
 * @returns {() => { allowed: boolean, retryAfterSec: number }}
 */
export function createSubmissionLimiter(cooldownMs = 4000) {
    let lastAcceptedAt = 0;
    return () => {
        const now = Date.now();
        const elapsed = now - lastAcceptedAt;
        if (lastAcceptedAt > 0 && elapsed < cooldownMs) {
            return {
                allowed: false,
                retryAfterSec: Math.ceil((cooldownMs - elapsed) / 1000)
            };
        }
        lastAcceptedAt = now;
        return { allowed: true, retryAfterSec: 0 };
    };
}

/**
 * Deeply freeze static configuration objects to prevent runtime prototype/property tampering.
 * @template T
 * @param {T} obj
 * @returns {T}
 */
export function deepFreeze(obj) {
    if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
        Object.freeze(obj);
        for (const key of Object.keys(obj)) {
            deepFreeze(obj[key]);
        }
    }
    return obj;
}

/**
 * Generate a 128-bit hex CSP nonce using CSPRNG.
 * @returns {string}
 */
export function generateNonce() {
    const cryptoObj = globalThis.crypto;
    if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
        throw new Error('Cryptographically secure random generator is unavailable.');
    }
    const bytes = new Uint8Array(16);
    cryptoObj.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Validate 128-bit hex CSP nonce format.
 * @param {string} nonce
 * @returns {boolean}
 */
export function validateNonce(nonce) {
    return typeof nonce === 'string' && /^[0-9a-f]{32}$/.test(nonce);
}

export const RATE_LIMIT_CONFIG = deepFreeze({
    windowMs: 60000,
    maxRequests: 10,
    cooldownMs: 5000
});

export const SESSION_CONFIG = deepFreeze({
    cookieOptions: {
        httpOnly: true,
        secure: true,
        sameSite: 'Strict',
        maxAge: 900000
    },
    tokenEntropy: 256,
    tokenRotationInterval: 900000
});

/**
 * Emit structured security audit telemetry.
 * @param {string} eventType
 * @param {Object} details
 * @param {string|null} ip
 */
export function logSecurityEvent(eventType, details = {}, ip = null) {
    console.warn(`[SECURITY] ${sanitizeToken(eventType, 'EVENT')}:`, {
        timestamp: new Date().toISOString(),
        eventType,
        details,
        ip
    });
}

export function logCSPViolation(violationDetails) {
    logSecurityEvent('CSP_VIOLATION', violationDetails);
}

export function logSSRFAttempt(targetUrl, sourceIp = null) {
    logSecurityEvent('SSRF_ATTEMPT', { targetUrl }, sourceIp);
}
