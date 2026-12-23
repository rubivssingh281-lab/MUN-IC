/**
 * Automated Static Application Security Audit
 * SAARTHI Model United Nations 2026
 *
 * Verifies:
 * 1. Valid JavaScript syntax across all source & page scripts
 * 2. CSS brace balance
 * 3. Zero unsafe DOM XSS sinks or dynamic evaluation in application JS
 * 4. Zero weak Math.random() usage in application JS
 * 5. Strict CSP & Referrer meta headers on every HTML page
 * 6. Zero inline <script> blocks or inline style="" attributes in HTML
 * 7. Version-pinned external CDN scripts/stylesheets with sha384 SRI & crossorigin
 * 8. Zero legacy placeholder contact leaks
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const failures = [];

function walkFiles(dir, extFilter) {
    const results = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name === '.git') continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            results.push(...walkFiles(full, extFilter));
        } else if (extFilter.includes(path.extname(entry.name).toLowerCase())) {
            results.push(full);
        }
    }
    return results;
}

const jsFiles = walkFiles(ROOT, ['.js', '.mjs']).filter(
    (f) => path.relative(ROOT, f).replace(/\\/g, '/') !== 'scripts/security-audit.mjs'
);
const htmlFiles = walkFiles(ROOT, ['.html']);

// 1. JS syntax + unsafe sinks + Math.random + placeholders
const forbiddenJsPatterns = [
    { name: 'innerHTML sink', re: /\.innerHTML\b/ },
    { name: 'outerHTML sink', re: /\.outerHTML\b/ },
    { name: 'insertAdjacentHTML sink', re: /\.insertAdjacentHTML\b/ },
    { name: 'document.write sink', re: /\bdocument\.write\s*\(/ },
    { name: 'eval() call', re: /\beval\s*\(/ },
    { name: 'new Function() call', re: /\bnew\s+Function\s*\(/ },
    { name: 'weak Math.random()', re: /\bMath\.random\s*\(/ },
    { name: 'placeholder contact', re: /saarthi2026\.com|98765\s*43210/i }
];

for (const file of jsFiles) {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    try {
        execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
    } catch (err) {
        failures.push(`[SYNTAX] ${rel}: ${err.message}`);
    }

    const content = fs.readFileSync(file, 'utf8');
    for (const rule of forbiddenJsPatterns) {
        if (rule.re.test(content)) {
            failures.push(`[JS-RULE] ${rel} matched forbidden ${rule.name}`);
        }
    }
}

// 2. HTML CSP, SRI, inline style/script, and placeholder checks
for (const file of htmlFiles) {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    const html = fs.readFileSync(file, 'utf8');

    if (!/<meta\s+http-equiv="Content-Security-Policy"/i.test(html)) {
        failures.push(`[HTML-CSP] ${rel} is missing Content-Security-Policy meta tag`);
    }
    if (/'unsafe-inline'|'unsafe-eval'/i.test(html)) {
        failures.push(`[HTML-CSP] ${rel} must not contain 'unsafe-inline' or 'unsafe-eval'`);
    }
    if (!/<meta\s+name="referrer"\s+content="strict-origin-when-cross-origin"/i.test(html)) {
        failures.push(`[HTML-REFERRER] ${rel} is missing strict Referrer-Policy meta tag`);
    }
    if (/\sstyle="[^"]*"/i.test(html)) {
        failures.push(`[HTML-INLINE-STYLE] ${rel} contains an inline style="..." attribute`);
    }

    // Inline scripts without src
    const scriptTags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
    for (const match of scriptTags) {
        const attrs = match[1];
        const body = match[2].trim();
        if (!/\bsrc=/i.test(attrs) && body.length > 0) {
            failures.push(`[HTML-INLINE-SCRIPT] ${rel} contains an inline <script> block`);
        }
        const srcMatch = attrs.match(/\bsrc="(https?:\/\/[^"]+)"/i);
        if (srcMatch) {
            if (!/\bintegrity="sha384-[^"]+"/i.test(attrs) || !/\bcrossorigin="anonymous"/i.test(attrs)) {
                failures.push(`[HTML-SRI] ${rel} external script ${srcMatch[1]} missing sha384 integrity or crossorigin="anonymous"`);
            }
        }
    }

    // External non-Google-Fonts stylesheets must have SRI
    const linkTags = [...html.matchAll(/<link\b([^>]*)>/gi)];
    for (const match of linkTags) {
        const attrs = match[1];
        if (!/\brel="stylesheet"/i.test(attrs)) continue;
        const hrefMatch = attrs.match(/\bhref="(https?:\/\/[^"]+)"/i);
        if (hrefMatch && !hrefMatch[1].startsWith('https://fonts.googleapis.com/')) {
            if (!/\bintegrity="sha384-[^"]+"/i.test(attrs) || !/\bcrossorigin="anonymous"/i.test(attrs)) {
                failures.push(`[HTML-SRI] ${rel} external stylesheet ${hrefMatch[1]} missing sha384 integrity or crossorigin="anonymous"`);
            }
        }
    }

    if (/saarthi2026\.com|98765\s*43210/i.test(html)) {
        failures.push(`[HTML-PLACEHOLDER] ${rel} contains legacy placeholder contact info`);
    }

    const idMatches = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    const dupIds = idMatches.filter((id, idx) => idMatches.indexOf(id) !== idx);
    if (dupIds.length > 0) {
        failures.push(`[HTML-IDS] ${rel} contains duplicate ID(s): ${[...new Set(dupIds)].join(', ')}`);
    }

    // Structural container tag balance check (excluding HTML comments)
    const htmlNoComments = html.replace(/<!--[\s\S]*?-->/g, '');
    for (const tag of ['header', 'main', 'footer', 'section', 'article', 'form', 'table']) {
        const opens = (htmlNoComments.match(new RegExp(`<${tag}(?:\\s|>)`, 'gi')) || []).length;
        const closes = (htmlNoComments.match(new RegExp(`</${tag}>`, 'gi')) || []).length;
        if (opens !== closes) {
            failures.push(`[HTML-BALANCE] ${rel} has unbalanced <${tag}> tags (open=${opens}, close=${closes})`);
        }
    }
}

// 3. CSS brace check
const cssPath = path.join(ROOT, 'styles.css');
const css = fs.readFileSync(cssPath, 'utf8');
let depth = 0;
for (const ch of css) {
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    if (depth < 0) {
        failures.push('[CSS] Unexpected closing brace in styles.css');
        break;
    }
}
if (depth !== 0) {
    failures.push(`[CSS] Unbalanced braces in styles.css (delta=${depth})`);
}

// 4. Required security artifacts & optimized WebP assets check
const requiredArtifacts = [
    '_headers',
    'SECURITY.md',
    '.well-known/security.txt',
    'src/core/security/SecurityGuard.js',
    'assets/hero-480.webp',
    'assets/hero-640.webp',
    'assets/hero-880.webp',
    'assets/logo-crest.webp',
    'assets/pattern-480.webp',
    'assets/pattern-900.webp',
    'assets/profile-320.webp'
];
for (const required of requiredArtifacts) {
    if (!fs.existsSync(path.join(ROOT, required))) {
        failures.push(`[ARTIFACT] Missing required security/asset file: ${required}`);
    }
}

if (failures.length > 0) {
    console.error(`Security audit failed with ${failures.length} finding(s):`);
    for (const f of failures) console.error(` - ${f}`);
    process.exit(1);
}

console.log(
    `[PASS] Security audit clean: ${jsFiles.length} JS files, ${htmlFiles.length} HTML pages, styles.css, and security artifacts verified.`
);
