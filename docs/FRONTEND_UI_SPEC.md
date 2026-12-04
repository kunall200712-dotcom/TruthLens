# TruthLens — Frontend Design & UI Specification

This document defines the complete visual design system, background architecture, color palette, button taxonomy, component placement, and animation choreography for rebuilding the **TruthLens** frontend. It is tailored to the TruthLens FastAPI backend (`POST /api/analyze`, `GET /api/health`, `GET/DELETE /api/history`) and its misinformation analysis pipeline (ML classifier, LLM reasoning, domain reputation, web corroboration, and image analysis).

---

## 1. Design Philosophy & Visual Identity

TruthLens should feel like a **modern forensic intelligence & editorial verification workbench**—authoritative, calm, razor-sharp, and trustworthy rather than flashy or cartoonish.

- **Clarity First:** Credibility scores, verdicts, and red flags must be readable at a single glance.
- **Forensic Precision:** Combine clean editorial typography for summaries/reasoning with monospace typography for scores, URLs, processing time, and ML feature weights.
- **Restrained Depth:** Use layered dark-slate surfaces, crisp 1px translucent borders, and subtle optical/lens ambient light rather than heavy drop shadows or busy neon gradients.
- **Zero-Clutter Workflow:** One unified smart input accepts URLs, headlines, or full articles—auto-detecting input type without forcing users through clunky tabs.

---

## 2. Color Palette & Design Tokens

A **Deep Slate Obsidian (Dark-First)** palette makes verdict accents pop cleanly without eye strain, while keeping long-form analysis comfortable to read.

### 2.1 Surface & Background Tokens

| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#070B14` | Root page background (deepest layer) |
| `--bg-surface-1` | `#0E1525` | Primary cards, composer container, history items |
| `--bg-surface-2` | `#151F34` | Elevated panels, hover surfaces, nested inner cards |
| `--bg-surface-glass` | `rgba(14, 21, 37, 0.72)` | Sticky navbar, floating action bars (`backdrop-filter: blur(16px)`) |
| `--border-subtle` | `rgba(148, 163, 184, 0.14)` | Default 1px card and input borders |
| `--border-strong` | `rgba(148, 163, 184, 0.28)` | Active/hover borders, dividers |

### 2.2 Typography Tokens

| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--text-primary` | `#F8FAFC` | Headings, verdict labels, primary body |
| `--text-secondary` | `#94A3B8` | Subtitles, metadata, secondary copy |
| `--text-muted` | `#64748B` | Placeholders, timestamps, character counters |
| `--text-inverse` | `#070B14` | Text on high-contrast bright primary buttons |

### 2.3 Brand & Interactive Accents

| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--brand-primary` | `#38BDF8` | Primary focus rings, optical lens accents, active links |
| `--brand-primary-hover` | `#7DD3FC` | Primary CTA hover state |
| `--brand-indigo` | `#6366F1` | Secondary ambient glow, AI pipeline badges, active steppers |
| `--brand-gradient` | `linear-gradient(135deg, #38BDF8 0%, #6366F1 100%)` | Primary "Analyze" CTA button & logo mark |

### 2.4 Semantic Verdict Palette (Mapped to Backend Verdicts)

Every verdict returned by `/api/analyze` maps strictly to a dedicated color family across badges, credibility gauges, and result card tints:

| Backend `verdict` | Accent Color | CSS Variable | Soft Surface Tint | Border Tint |
| :--- | :--- | :--- | :--- | :--- |
| `"Likely Real"` | `#34D399` (Emerald) | `--verdict-real` | `rgba(52, 211, 153, 0.10)` | `rgba(52, 211, 153, 0.35)` |
| `"Likely Fake"` | `#FB7185` (Rose Red) | `--verdict-fake` | `rgba(251, 113, 133, 0.10)` | `rgba(251, 113, 133, 0.35)` |
| `"Misleading"` | `#FB923C` (Amber Orange) | `--verdict-misleading` | `rgba(251, 146, 60, 0.10)` | `rgba(251, 146, 60, 0.35)` |
| `"Mixed"` | `#FACC15` (Signal Yellow) | `--verdict-mixed` | `rgba(250, 204, 21, 0.10)` | `rgba(250, 204, 21, 0.35)` |
| `"Unverified"` / Fallback | `#94A3B8` (Cool Slate) | `--verdict-neutral` | `rgba(148, 163, 184, 0.10)` | `rgba(148, 163, 184, 0.30)` |

### 2.5 Signal & Pipeline Indicators

- **Red Flags / Fake ML Weight:** `#FB7185` on `rgba(251, 113, 133, 0.10)`
- **Credible Signals / Real ML Weight:** `#34D399` on `rgba(52, 211, 153, 0.10)`
- **Manipulation Tactics Chips:** `#F59E0B` on `rgba(245, 158, 11, 0.10)`
- **System Online Dot (`/api/health` OK):** `#34D399` with soft pulse halo
- **System Offline / Degraded Dot:** `#FB7185` (offline) / `#FACC15` (ML-only fallback when LLM keys are missing)

---

## 3. Background Architecture

Rather than a flat solid color or distracting video/particle canvas, TruthLens uses a **3-layer atmospheric optical background** rendered behind the main container (`position: fixed; inset: 0; pointer-events: none; z-index: -1`):

1. **Layer 1 — Deep Obsidian Base:**
   Solid `#070B14` canvas preventing bright flash on route switches.
2. **Layer 2 — Subtle Optical Mesh Glows:**
   - Top-center soft radial bloom (`rgba(56, 189, 248, 0.10)` fading to transparent at `60%`) evoking a lens spotlight behind the hero input.
   - Bottom-right secondary indigo glow (`rgba(99, 102, 241, 0.08)` fading to transparent at `55%`).
   - **Dynamic Verdict Shift (Results View Only):** When viewing an analysis result, the top-center radial bloom smoothly transitions (`transition: background 800ms ease`) to a very subtle `8%` opacity tint of the active verdict color (emerald for `Likely Real`, rose for `Likely Fake`, amber for `Misleading`, yellow for `Mixed`).
3. **Layer 3 — Precision Forensic Micro-Grid + Vignette:**
   - A `32px × 32px` hairline dot or grid pattern (`rgba(148, 163, 184, 0.05)`), masked with a radial gradient so it fades out cleanly toward the viewport edges (`mask-image: radial-gradient(ellipse at center, black 30%, transparent 80%)`).
   - Optional ultra-subtle SVG fractal noise overlay at `2%` opacity to eliminate gradient banding.

---

## 4. Typography System

- **Display / Headings:** `Plus Jakarta Sans` or `Space Grotesk` (weights `600`, `700`; tight letter-spacing `-0.02em`).
- **Body / Reading:** `Inter` (weights `400`, `500`, `600`; line-height `1.6` for comfortable reading of reasoning and summaries).
- **Forensic / Data Mono:** `JetBrains Mono` (weights `400`, `500`, `600`) for credibility scores (`87/100`), processing times (`1,420ms`), domain names, ML probabilities, and API status.

---

## 5. Button System (Types, Styling & States)

Every interactive control must belong to a clear visual tier so the user always knows the primary action on screen.

### 5.1 Button Taxonomy

| Variant | Visual Style | Dimensions & Radius | Where Used |
| :--- | :--- | :--- | :--- |
| **Primary CTA** | `--brand-gradient` fill, `#070B14` or `#FFFFFF` bold text, subtle outer glow (`0 0 24px rgba(56,189,248,0.28)`) | Height `44px–48px`, `px-6`, `rounded-xl` (`12px`) | **"Analyze Content"** submit button, **"New Analysis"** |
| **Secondary Action** | `--bg-surface-2` fill, `1px solid --border-strong`, `--text-primary` text | Height `40px`, `px-4`, `rounded-xl` (`12px`) | **"Copy Report"**, **"Export JSON"**, **"Paste URL"** |
| **Ghost / Nav Button** | Transparent default; hover shows `rgba(148,163,184,0.10)` pill fill | Height `36px`, `px-3.5`, `rounded-lg` (`8px`) | Top navbar links (`Analyze`, `History`, `About`), **"Clear Input"** |
| **Quick-Test Preset Chips** | `--bg-surface-1` fill, `1px solid --border-subtle`, small colored dot + truncated label | Height `32px`, `px-3`, `rounded-full` (`9999px`) | Sample claims below input box (e.g., *Credible News*, *Clickbait Hoax*, *Misleading Stat*) |
| **Filter / Segmented Pills** | Grouped container (`--bg-surface-1`, `p-1`, `rounded-xl`); active pill uses `--bg-surface-2` + crisp border | Height `34px`, `px-3`, `rounded-lg` | History verdict filters (`All`, `Likely Real`, `Likely Fake`, `Misleading`, `Mixed`) |
| **Icon Button** | Square `36px × 36px`, `rounded-lg`, subtle border on hover | `36px × 36px` | Copy link, delete single history item, expand/collapse accordion, external source link |
| **Destructive Action** | Transparent with `rgba(251,113,133,0.35)` border and `#FB7185` text; hover fills `rgba(251,113,133,0.15)` | Height `38px`, `px-4`, `rounded-xl` | **"Clear All History"** (requires inline confirmation step) |

### 5.2 Mandatory Interactive States

- **Hover:** `translateY(-1px)` lift on Primary/Secondary buttons; border brightens to `--border-strong`; subtle glow intensification (`150ms ease-out`).
- **Active / Pressed:** `scale(0.98)` tactile press response (`80ms`).
- **Focus-Visible (Accessibility):** `2px solid #38BDF8` ring with `2px` offset (`outline-offset: 2px`) on keyboard navigation.
- **Disabled:** `opacity: 0.45`, `cursor: not-allowed`, no hover lift or glow (e.g., when input has `< 10` characters or request is in flight).
- **Loading (Analyze Button):** Replaces icon with crisp `16px` spinner, changes label to `"Analyzing..."`, locks button width to prevent layout shift.

---

## 6. Layout & Component Placement Blueprint

Maintain a centered max-width container (`max-w-6xl`, `1152px`) for dashboards and a focused reading column (`max-w-3xl`, `768px`) for the home composer.

### 6.1 Global Sticky Top Navigation Bar (`height: 64px`)

```text
+-----------------------------------------------------------------------------------+
| [Logo: TruthLens]        [ Analyze ]  [ History (badge) ]  [ About ]   [● API OK] |
+-----------------------------------------------------------------------------------+
```

- **Left:** TruthLens optical-lens SVG mark + brand wordmark (clicking resets to Home).
- **Center:** 3 clean navigation items (`Analyze`, `History` with live cached count badge, `About`). Active route gets a bright text color and subtle bottom indicator pill.
- **Right:** Compact **Backend Health Status Pill** powered by `GET /api/health` (shows live dot + `"Engine Ready"` / `"ML Local Mode"` / `"API Offline"`; clicking opens a small popover listing active providers: ML Classifier, Groq, Cohere, Serper/DuckDuckGo).

### 6.2 Home / Verification Workspace (`/`)

Centered vertically with generous breathing room (`pt-16 pb-24`):

1. **Hero Header (Centered, `max-w-2xl`):**
   - Small eyebrow pill: `AI + ML Misinformation Forensics`
   - Bold 2-line headline (`36px–48px`): *"Verify Any Claim, Headline, or Article in Seconds."*
   - Concise 1-line subtitle explaining multi-signal verification (ML classifier, AI reasoning, domain reputation, and web corroboration).
2. **Unified Smart Input Card (`max-w-3xl`, `--bg-surface-1`, `rounded-2xl`, `p-4`):**
   - **Top Micro-Bar (inside card):** Auto-detected input badge on the left (`URL Detected`, `Short Claim`, or `Full Article`) + **Paste from Clipboard** ghost button and **Clear** ghost button on the right (shown when text exists).
   - **Textarea:** Generous `min-h-[140px]`, auto-expanding up to `320px`, transparent background, clean focus highlight on the outer card border.
   - **Bottom Action Footer (inside card, separated by subtle hairline):**
     - **Left:** Live character counter (turns emerald once `≥ 10` chars) + keyboard shortcut hint (`Ctrl + Enter to analyze`).
     - **Right:** Primary **"Analyze Content →"** CTA button anchored cleanly in the bottom-right corner where the user's eye naturally finishes typing.
3. **Quick-Test Sample Strip (Directly below the input card, centered):**
   - Label `"Try a sample:"` followed by 3–4 wrapping **Preset Chips** (one clearly credible claim, one sensational hoax, one misleading/mixed headline) that populate the composer immediately.
4. **Compact Capability Strip (Bottom of fold, 3 columns):**
   - 3 minimal icon + one-line cards highlighting: *Trained ML Model (98% acc)*, *Web Corroboration*, and *Manipulation & Bias Detection*.

### 6.3 Live Analysis / Scanning State

While `POST /api/analyze` is running (typically 1–6 seconds), transition smoothly in place into a focused **Forensic Progress Card** (`max-w-xl`, centered):

- Animated scanning header with an optical lens pulse.
- **4-Step Pipeline Checklist** lighting up progressively:
  1. Extracting content & domain metadata
  2. Running TF-IDF + Logistic Regression ML classifier
  3. Cross-checking key claims against web sources
  4. Synthesizing credibility verdict & manipulation signals
- Secondary **"Cancel"** ghost button placed at the bottom-center (aborts fetch via `AbortController`).

### 6.4 Results Dashboard (`/results/:id` or inline view)

Structured as a scannable **2-tier Forensic Bento Layout** (`max-w-6xl`):

1. **Top Utility Bar:**
   - **Left:** `← Back / New Analysis` button + `input_type` pill (`URL`, `Short Claim`, `Full Article`) + `processing_time_ms` mono badge.
   - **Right:** Secondary **"Copy Summary"** button + **"Export JSON"** icon button.
2. **Article Metadata Banner (Conditional — shown only if `input_type === "URL"` and `article_metadata` exists):**
   - Slim horizontal strip displaying article title, domain favicon/name, publication date, and an external-link icon button to the source URL.
3. **Hero Verdict Card (Full-width, tinted with active verdict color):**
   - **Left (~240px):** Animated **Circular Credibility Gauge** (`0–100` in large monospace digits, stroke colored by verdict) + Confidence pill (`High / Medium / Low Confidence`).
   - **Right (flex-1):** Large Verdict Title (`Likely Real`, `Likely Fake`, `Misleading`, `Mixed`), concise **Executive Summary** paragraph, and a highlighted **"Recommended Action / Advice"** callout bar at the bottom.
4. **Primary Bento Grid (2 columns on Desktop, 1 column on Mobile, `gap-5`):**
   - **Left Column:**
     - **Red Flags Card** (rose bullet indicators; empty state shows `"No major red flags detected"`).
     - **Credible Signals Card** (emerald bullet indicators).
     - **Manipulation Tactics Card** (amber pill tags — e.g., *Appeal to Fear*, *False Urgency*).
     - **Detailed AI Reasoning Card** (clean readable prose block).
   - **Right Column:**
     - **ML Classifier Breakdown Card** (`ml_prediction`): Dual horizontal probability bar (`Real %` vs `Fake %`), model metadata (`98.0% accuracy • 46k samples`), and top weighted keyword chips (`top_signals` colored emerald/rose by direction).
     - **Domain & Cited Sources Card**: `domain_info` badge showing Domain Name, Credibility Rating, and Political/Editorial Bias meter + compact list of `cited_sources`.
     - **Web Corroboration Accordion** (`corroboration_results`): Expandable cards per extracted `key_claim`, showing matching web snippets with clickable outbound links.
     - **Image Forensics Card** (Conditional — shown only when `image_analysis` is non-empty).

### 6.5 History Page (`/history`)

1. **Page Header Row:**
   - **Left:** `"Analysis History"` title + subtitle (`"Recent session verifications stored in backend memory"`).
   - **Right:** Destructive **"Clear All"** button (disabled when empty; shows inline `"Confirm Clear?"` toggle before calling `DELETE /api/history`).
2. **Filter & Search Toolbar:**
   - **Left:** Verdict Filter Pills (`All`, `Likely Real`, `Likely Fake`, `Misleading`, `Mixed`).
   - **Right:** Compact search input filtering by summary, claim text, or domain.
3. **History List / Grid:**
   - Clean horizontal cards (`--bg-surface-1`, verdict-colored `3px` left accent bar) displaying: Verdict Pill, Score (`72/100`), truncated Title/Summary, Timestamp + Input Type tag, and on the right edge: **"Open"** button + **Delete (`×`)** icon button (`DELETE /api/history/{id}`).
   - **Empty State:** Centered minimal illustration/icon + `"No analyses yet"` + Primary **"Analyze Your First Claim"** button.

### 6.6 Responsive Placement Rules

- **Desktop (`≥ 1024px`):** Full navbar, 2-column Bento results grid, horizontal Hero Verdict layout.
- **Tablet (`768px – 1023px`):** Hero Verdict stays horizontal; Bento collapses cleanly to 2 balanced columns or 1 column for long tables.
- **Mobile (`< 768px`):**
  - Navbar collapses links into a compact top bar or bottom pill switcher.
  - Composer footer stacks character count above a full-width Primary **"Analyze Content"** button (`w-full`).
  - Hero Verdict stacks Circular Gauge centered above Verdict text.
  - All Bento cards stack into a single vertical column with `16px` padding.

---

## 7. Animations & Motion System

Motion in TruthLens should feel **crisp, mechanical, and optical** (like a precision camera lens focusing)—never bouncy, floaty, or sluggish.

### 7.1 Motion Tokens

| Token | Value | Purpose |
| :--- | :--- | :--- |
| `--ease-out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` | Card entrances, modal reveals, gauge fills |
| `--ease-standard` | `cubic-bezier(0.4, 0, 0.2, 1)` | Hover transitions, borders, color shifts |
| `--dur-fast` | `150ms` | Button hovers, focus rings, chip taps |
| `--dur-base` | `280ms` | Page/view transitions, accordion expand/collapse |
| `--dur-slow` | `700ms` | Credibility gauge SVG sweep, background verdict tint shift |

### 7.2 Specific Animation Choreography

1. **Ambient Background Drift (Ultra-Slow):**
   The top and bottom radial glows gently breathe in scale (`1.0 → 1.06 → 1.0`) and subtle translation over an `18s` infinite `ease-in-out` loop using GPU-only `transform` and `opacity` (zero repaints).
2. **Hero & Card Stagger Entrance:**
   Cards enter with `opacity: 0 → 1` and `translateY(12px → 0)` over `320ms` (`--ease-out-expo`), staggered by `55ms` per card—fast enough to feel instant, smooth enough to guide the eye.
3. **Smart Input Focus Halo:**
   Focusing the textarea smoothly illuminates the composer border to `#38BDF8` (`45%` opacity) with a soft `0 0 0 4px rgba(56, 189, 248, 0.12)` outer ring (`200ms`).
4. **Forensic Scanning Animation (Loading State):**
   - A thin translucent cyan scan-line glides vertically across the scanning badge (`2.2s linear infinite`).
   - Each pipeline step checks off smoothly with a scale-in checkmark (`scale(0.6) → scale(1)`).
5. **Credibility Score Gauge Draw (Signature Moment):**
   - When results mount, the circular SVG `stroke-dashoffset` sweeps smoothly from `0` to the final `credibility_score` over `850ms` (`--ease-out-expo`).
   - The numeric readout counts up simultaneously (`0 → score`) via `requestAnimationFrame`.
   - ML probability bars (`real_probability` / `fake_probability`) expand horizontally from `0%` over `600ms`.
6. **Micro-Interactions:**
   - Clicking **"Copy Summary"** swaps the clipboard icon to an emerald checkmark + `"Copied"` label for `1.8s`.
   - Deleting a history item smoothly collapses its height and fades opacity out (`220ms`) before removing it from the DOM.
   - Accordions (Web Corroboration) rotate their chevron `180deg` (`200ms`) with smooth CSS grid-row expansion (`grid-template-rows: 0fr → 1fr`).

### 7.3 Accessibility & Performance Guardrails

- **Reduced Motion:** Wrap all ambient loops, slides, and sweeps in `@media (prefers-reduced-motion: reduce)` so motion degrades gracefully to instant opacity fades (`duration: 0.01ms`) and static gauges.
- **GPU-Only Properties:** Animate strictly `transform`, `opacity`, and `stroke-dashoffset`—avoid animating `width`, `height`, `top`, or `box-shadow` continuously.

---

## 8. Recommended Tech Stack & File Organization

When rebuilding inside `frontend/`, this minimal structure maps cleanly to the design above:

- **Framework:** React 18 + Vite + Tailwind CSS
- **Icons:** `lucide-react` (consistent `1.75px` stroke forensic icons)
- **Motion (Optional):** `framer-motion` or lightweight CSS keyframes + transitions
- **Suggested Structure:**
  - `src/styles/tokens.css` — CSS variables for palette, verdict colors, and motion tokens
  - `src/components/background/OpticalBackground.jsx` — 3-layer atmospheric background with verdict tint support
  - `src/components/layout/Navbar.jsx` — Sticky glass nav + live `/api/health` indicator
  - `src/components/analyze/SmartComposer.jsx` — Auto-detecting input box, sample chips, primary CTA
  - `src/components/analyze/ScanningLoader.jsx` — 4-step pipeline animation + cancel action
  - `src/components/results/CredibilityGauge.jsx` — Animated SVG ring + numeric count-up
  - `src/components/results/ResultsDashboard.jsx` — Bento layout for verdict, signals, ML model, domain, corroboration
  - `src/pages/HomePage.jsx`, `ResultsPage.jsx`, `HistoryPage.jsx`, `AboutPage.jsx`
  - `src/services/api.js` — Typed/clean wrappers for `POST /api/analyze`, `GET /api/health`, `GET/DELETE /api/history`
