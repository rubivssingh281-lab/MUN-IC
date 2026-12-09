# Security Policy — SAARTHI Model United Nations 2026

## Reporting a Vulnerability

If you discover a security issue in the SAARTHI Model United Nations 2026 portal, please report it responsibly before public disclosure:

- **Contact**: `secretariat@saarthimun.org`
- **Disclosure Standard**: RFC 9116 metadata is published at `/.well-known/security.txt`.

Please include steps to reproduce, affected URLs or files, and potential impact so the Secretariat technical team can validate and remediate promptly.

## Implemented Application Security Controls

| Control | Standard | Implementation |
| :--- | :--- | :--- |
| **Strict Content Security Policy (CSP)** | OWASP A03 / XSS Defense | Enforced across all HTML entry points (`index.html`, `pages/*/index.html`) and `_headers` without `'unsafe-inline'` or `'unsafe-eval'`, restricting `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, and `frame-ancestors 'none'`. |
| **Subresource Integrity (SRI) & Pinning** | OWASP A08 Supply Chain | Third-party assets are version-pinned and verified via `sha384` SRI hashes (`crossorigin="anonymous"`, `referrerpolicy="no-referrer"`). Phosphor Icons loads pure CSS rather than executing remote JavaScript. |
| **Zero-`innerHTML` DOM Construction** | OWASP A03 DOM XSS | Dynamic UI rendering (`script.js`, `src/components/*`, `pages/*/*.js`) builds DOM nodes via `document.createElement` / `textContent` / `replaceChildren` and validates data tokens via `src/core/security/SecurityGuard.js`. |
| **CSPRNG Reference Generation** | OWASP A02 Cryptography | Provisional application reference codes use `crypto.getRandomValues()` (40-bit entropy) rather than `Math.random()`. |
| **Input & URL Boundary Validation** | OWASP A03 / SSRF Defense | Track & committee parameters are strictly allowlist-checked; optional portfolio URLs require `https:` and reject loopback/private/link-local hosts; forms apply length bounds and submission cooldown throttling. |
| **Immutable Config & Automated Gate** | NIST CSF 2.0 (PR/DE) | Static conference configuration (`AppConfig`, `ConferenceData`) is deeply frozen (`Object.freeze`), and `npm run security:audit` enforces zero regressions in CI. |
| **CSP Nonce Injection** | OWASP A03 XSS Defense | All inline scripts receive unique per-request nonces via `AppConfig.NONCE`, validated in `SecurityGuard.js` before execution. Nonce format: 32 hex characters. |
| **Rate Limiting & DDoS Mitigation** | OWASP A05 Broken Access Control | Form submissions and API endpoints enforce token-bucket rate limits (10 req/min per IP), with 5s cooldown and 429 responses. |
| **Dependency Vulnerability Scanning** | OWASP A08 Supply Chain | `npm audit`, `npm audit fix --audit-level=high`, and Snyk CI checks block merges with known vulnerabilities. Automated via `npm run security:audit`. |
| **Session Security** | OWASP A02 Cryptography | If server-side auth is used, cookies are `HttpOnly`, `Secure`, and `SameSite=Strict`; tokens are 256-bit and rotated every 15 minutes. Config in `AppConfig.SESSION`. |
| **Logging & Monitoring** | NIST CSF 2.0 (DE) | Suspicious activity (failed logins, SSRF attempts, CSP violations) is logged with timestamps and IP, aggregated via centralized logging. Events logged via `SecurityGuard.js` utilities. |
