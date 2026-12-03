# SAARTHI Model United Nations 2026 Portal

> *"Diplomacy, Dialogue, and Dharma"*

An editorial, legacy-inspired conference portal for **SAARTHI Model United Nations 2026**, uniting the streamlined clarity of premier international MUN websites with royal midnight-navy and burnished-gold heritage.

## Core Enhancements & Features

- **Instant First Paint & Curtain Raiser Cinema**: Replaces the blocking preloader with immediate above-the-fold clarity, while showcasing `assets/loadingVID.mp4` inside an on-demand Curtain Raiser modal.
- **Chancellery Editorial Design System**: Pairs `Cormorant Garamond` editorial headings with `Cinzel` institutional seals and `Inter` UI typography across a restrained obsidian-navy, warm ivory, and antique-gold palette, while retaining full design token compatibility with multi-page views (`pages/*`).
- **Secretariat Dispatch & Governance**: Features a formal *Letter from the Secretariat*, three institutional pillars, Conference Leadership profiles (including Founder & Patron Ipshita Chaudhary), and a 4-phase conference milestone calendar.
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
- **Adaptive Track Registration & Reference Receipt**: Dynamically switches track-specific fields (Individual, School Delegation, Executive Board, Rapporteur), computes itemized INR contributions, and issues a cryptographically random (`crypto.getRandomValues`) Provisional Reference ID.
- **Application Security Hardening**:
  - Strict Content Security Policy (`<meta http-equiv="Content-Security-Policy">` + `_headers`) with zero `'unsafe-inline'` scripts or styles.
  - Version-pinned CDN dependencies with `sha384` Subresource Integrity (SRI) and CSS-only icon loading.
  - Zero-`innerHTML` DOM construction, input & HTTPS URL validation (`src/core/security/SecurityGuard.js`), and submission rate-limiting.
  - Disclosure metadata in `SECURITY.md` and `.well-known/security.txt`.

## Security Verification

Run the built-in static security audit gate locally:

```bash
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
