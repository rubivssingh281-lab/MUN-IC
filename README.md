# SAARTHI Model United Nations 2026 Portal

> *"Diplomacy, Dialogue, and Dharma"*

An editorial, legacy-inspired conference portal for **SAARTHI Model United Nations 2026**, uniting the streamlined clarity of premier international MUN websites with royal midnight-navy and burnished-gold heritage.

## Core Enhancements & Features

- **Instant First Paint & Curtain Raiser Cinema**: Replaces the blocking preloader with immediate above-the-fold clarity, while showcasing `assets/loadingVID.mp4` inside an on-demand Curtain Raiser modal.
- **Chancellery Editorial Design System**: Pairs `Cormorant Garamond` editorial headings with `Cinzel` institutional seals and `Inter` UI typography across a restrained obsidian-navy, warm ivory, and antique-gold palette, while retaining full design token compatibility with multi-page views (`pages/*`).
- **Secretariat Dispatch, Swagatam & Bhasha Toggle**: Features an interactive *Shahi Patrika* fold/unseal dispatch with Jharokha corner accents, a Bandhanwar *Toran* garland, `?guest=` / `?delegation=` personalized **Swagatam** cordial greeting, an interactive **EN / हिन्दी (Devanagari)** Bhasha toggle across hero mottos and section titles, Conference Leadership profiles, and a visibility-aware live countdown clock.
- **Performance & WebP Media Optimization**: Responsive `<picture>` WebP assets (`hero-880.webp`, `hero-640.webp`, `hero-480.webp`, `logo-crest.webp`, `pattern-900.webp`, `pattern-480.webp`, `profile-320.webp`) reduce initial image payload by ~92%, paired with `fetchpriority="high"` LCP preload, `dns-prefetch`, explicit image dimensions (`CLS = 0`), Lenis bypass on touch/mobile/Data-Saver + tab visibility pause, `scroll-margin-top` anchor offsets, and `content-visibility: auto` on below-fold sections.
- **GPU-Composited Imaging Animations**: Top gold scroll-progress thread (`scaleX`), subtle hero Ken Burns breath, scroll-reactive & counter-rotating SVG Mandala halo rings, rotating dashed Jharokha portrait halos, marigold petal celebration shower (`#petalStage`) on Diya lighting, floating golden ember motes, silk-curtain `clip-path` artwork reveal, cursor-reactive golden diya spotlight + 3D tilt parallax on `#heroArtworkFrame`, and staggered scroll reveals—all guarded by `prefers-reduced-motion`.
- **Ceremonial Rituals & Sabha Raga**: Interactive SVG **Deep Prajjwalan** brass diya lighting ritual (with marigold petal shower) and zero-dependency Web Audio API **Sabha Raga** tanpura/bansuri harmonic ambience toggle.
- **Karyakram Multi-Day Order of Assembly**: Interactive tabs across *Pre-Assembly*, *Day I · Shubharambh*, *Day II · Manthan & Sandhya*, and *Day III · Samapan*, plus 1-click `.ics` calendar export.
- **Vastra Shaili, Atithi Seva & Sabha Sankalp**: Attire lookbook with color swatches (*Sabha Formal*, *Bharatiya Rajneeti*, *Sandhya Gala*), interactive **Find Your Sabha Look** recommender, tabbed *Atithi Seva Concierge* (*Residence*, *Satvik & Gala Bhojan*, *Yatra & Arrival*), persisted **Yatra & Assembly Readiness** checklist, a sanitized *Sabha Sankalp* delegate pledge wall with auspicious emblem selection, and a downloadable vector **Digital Amantran Pass (.svg)** on registration.
- **Filterable 7-Council Academic Matrix**:
  - **UNGA**: Addressing Global Sovereign Debt & Economic Stability
  - **WHO** *(Beginner Friendly)*: Post-Pandemic Healthcare Infrastructure in the Global South
  - **AIPPM**: Electoral Reform, Federal Autonomy & State Delimitation
  - **UNCSW**: Women in STEM & Protection in Conflict Zones
  - **UNHRC**: Right to Privacy in the Age of Mass Digital Surveillance
  - **NATO**: Article 5 Deterrence & Baltic Regional Defense
  - **MAHABHARATA** *(Flagship Special Crisis)*: Moral Statecraft & Strategic Diplomacy in Hastinapur
- **Committee-Scoped Country Matrix**: Opening a committee's matrix pre-filters directly to that council, displays its agenda and procedural format, and lets delegates click any country or character chip to pre-fill registration.
- **Rules & Prospectus Center**: Includes an interactive Rules of Procedure / Position Paper / Attire guide modal, printable Conference Prospectus preview, and client-side Markdown handbook download (`SAARTHI_2026_Delegate_Handbook.md`).
- **Adaptive Track Registration & Reference Receipt**: Dynamically switches track-specific fields (Individual, School Delegation, Executive Board, Rapporteur), disables inactive track controls cleanly, computes live contingent-scaled INR contributions, and issues a cryptographically random (`crypto.getRandomValues`) Provisional Reference ID.
- **Application Security Hardening**:
  - Strict Content Security Policy (`<meta http-equiv="Content-Security-Policy">` + `_headers`) with zero `'unsafe-inline'` scripts or styles.
  - Version-pinned CDN dependencies with `sha384` Subresource Integrity (SRI) and CSS-only icon loading.
  - Zero-`innerHTML` DOM construction, input/guest sanitizer (`sanitizeGuestLabel`), HTTPS URL validation (`src/core/security/SecurityGuard.js`), and submission rate-limiting.
  - Disclosure metadata in `SECURITY.md` and `.well-known/security.txt`.

## Verification & Security Audit

Run the built-in unit tests and static security audit gate locally:

```bash
npm test
# or individually:
npm run security:audit
```

## Tech Stack

- **Frontend**: Semantic HTML5, CSS3 Custom Properties, Vanilla JavaScript (ES6+)
- **Libraries**:
  - [Lenis](https://github.com/darkroomengineering/lenis) (Smooth scroll with graceful native fallback)
  - Phosphor Icons
  - Google Fonts (`Cormorant Garamond`, `Cinzel`, `Inter`)

## Running Locally

Serve the repository over any static HTTP server:

```bash
npm start
# or: npx serve . -l 3000
```

Visit `http://localhost:3000`.
