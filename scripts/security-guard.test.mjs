import test from 'node:test';
import assert from 'node:assert/strict';

import {
    escapeHtml,
    sanitizeToken,
    pickAllowed,
    sanitizeLocalHref,
    validateExternalHttpsUrl,
    generateSecureReferenceId,
    validateRegistrationPayload,
    createSubmissionLimiter,
    deepFreeze,
    sanitizeGuestLabel,
    ALLOWED_TRACKS,
    ALLOWED_COMMITTEES
} from '../src/core/security/SecurityGuard.js';

test('escapeHtml neutralizes HTML and quote injection payloads', () => {
    const payload = `<script>alert("xss" & '1' \`backtick\`)</script>`;
    const escaped = escapeHtml(payload);
    assert.equal(
        escaped,
        '&lt;script&gt;alert(&quot;xss&quot; &amp; &#39;1&#39; &#96;backtick&#96;)&lt;/script&gt;'
    );
});

test('sanitizeToken and pickAllowed reject malicious tokens', () => {
    assert.equal(sanitizeToken('ph-shield-check', 'fallback'), 'ph-shield-check');
    assert.equal(sanitizeToken('x" onclick="alert(1)', 'fallback'), 'fallback');
    assert.equal(pickAllowed('UNGA', ALLOWED_COMMITTEES), 'UNGA');
    assert.equal(pickAllowed('UNGA<script>', ALLOWED_COMMITTEES, null), null);
    assert.equal(pickAllowed('school', ALLOWED_TRACKS), 'school');
    assert.equal(pickAllowed('admin', ALLOWED_TRACKS, null), null);
});

test('sanitizeLocalHref blocks javascript:, data:, and protocol-relative URLs', () => {
    assert.equal(sanitizeLocalHref('assets/profile.jpg'), 'assets/profile.jpg');
    assert.equal(sanitizeLocalHref('../../assets/profile.jpg'), '../../assets/profile.jpg');
    assert.equal(sanitizeLocalHref('assets/../secret.txt', '#'), '#');
    assert.equal(sanitizeLocalHref('#registration'), '#registration');
    assert.equal(sanitizeLocalHref('javascript:alert(1)', '#'), '#');
    assert.equal(sanitizeLocalHref('data:text/html,<script>', '#'), '#');
    assert.equal(sanitizeLocalHref('//evil.example/payload.js', '#'), '#');
});

test('validateExternalHttpsUrl enforces public HTTPS and blocks SSRF targets', () => {
    assert.deepEqual(validateExternalHttpsUrl(''), { valid: true, normalized: '' });
    assert.equal(validateExternalHttpsUrl('https://portfolio.example.org/work').valid, true);
    assert.equal(validateExternalHttpsUrl('http://portfolio.example.org').valid, false);
    assert.equal(validateExternalHttpsUrl('javascript:alert(1)').valid, false);
    assert.equal(validateExternalHttpsUrl('https://127.0.0.1/admin').valid, false);
    assert.equal(validateExternalHttpsUrl('https://169.254.169.254/latest/meta-data').valid, false);
    assert.equal(validateExternalHttpsUrl('https://10.0.0.1/internal').valid, false);
    assert.equal(validateExternalHttpsUrl('https://192.168.1.1/').valid, false);
    assert.equal(validateExternalHttpsUrl('https://localhost:3000/').valid, false);
    assert.equal(validateExternalHttpsUrl('https://user:pass@example.org/').valid, false);
});

test('generateSecureReferenceId produces CSPRNG-backed unique formatted tokens', () => {
    const a = generateSecureReferenceId();
    const b = generateSecureReferenceId();
    assert.match(a, /^SMUN-2026-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/);
    assert.match(b, /^SMUN-2026-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/);
    assert.notEqual(a, b);
});

test('validateRegistrationPayload accepts valid delegates and rejects malformed input', () => {
    const valid = validateRegistrationPayload({
        fullName: 'Aarav Sharma',
        email: 'aarav@university.edu',
        phone: '+91 98111 22334',
        institution: 'Delhi University',
        track: 'individual',
        committee: 'UNGA',
        portfolio: 'India'
    });
    assert.equal(valid.ok, true);

    const badTrack = validateRegistrationPayload({
        fullName: 'Aarav Sharma',
        email: 'aarav@university.edu',
        phone: '+91 98111 22334',
        institution: 'Delhi University',
        track: 'superuser',
        committee: 'UNGA'
    });
    assert.equal(badTrack.ok, false);

    const badUrl = validateRegistrationPayload({
        fullName: 'Aarav Sharma',
        email: 'aarav@university.edu',
        phone: '+91 98111 22334',
        institution: 'Delhi University',
        track: 'rapporteur',
        committee: 'UNHRC',
        pressRole: 'Journalist',
        pressPortfolio: 'http://127.0.0.1:8080/leak'
    });
    assert.equal(badUrl.ok, false);
});

test('validateRegistrationPayload requires an integer contingent size from 3 to 100', () => {
    const schoolApplication = {
        fullName: 'Aarav Sharma',
        email: 'aarav@university.edu',
        phone: '+91 98111 22334',
        institution: 'Delhi University',
        track: 'school',
        committee: 'UNGA',
        contingentSize: '12'
    };

    assert.equal(validateRegistrationPayload(schoolApplication).ok, true);

    for (const contingentSize of ['3.5', '3abc', '3e1', '2', '101']) {
        assert.equal(
            validateRegistrationPayload({ ...schoolApplication, contingentSize }).ok,
            false,
            `Expected contingent size "${contingentSize}" to be rejected`
        );
    }
});

test('createSubmissionLimiter enforces cooldown and deepFreeze prevents tampering', () => {
    const check = createSubmissionLimiter(5000);
    assert.equal(check().allowed, true);
    assert.equal(check().allowed, false);

    const cfg = deepFreeze({ nested: { email: 'secretariat@saarthimun.org' } });
    assert.throws(() => {
        cfg.nested.email = 'attacker@evil.com';
    }, TypeError);
});

test('sanitizeGuestLabel strips unsafe characters and enforces length bounds', () => {
    assert.equal(sanitizeGuestLabel('  Sharma   Family & Co. '), 'Sharma Family & Co.');
    assert.equal(sanitizeGuestLabel('<script>alert(1)</script>'), 'scriptalert1script');
    assert.equal(sanitizeGuestLabel('A'), '');
    assert.equal(sanitizeGuestLabel(''), '');
    assert.equal(sanitizeGuestLabel('X'.repeat(80)).length, 40);
});
