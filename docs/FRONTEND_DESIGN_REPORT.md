# TruthLens Frontend Blueprint & Button Placement Report

This report defines the architecture, page count, backend integration, and exact UI button placements for the new TruthLens frontend, aligned with the FastAPI backend (`backend/routers/analyze.py`, `backend/models/response_models.py`) and `FRONTEND_API_CONTRACT.md`.

---

## 1. How Many Pages Will There Be?

The frontend will be a **3-page Single Page Application (SPA)** wrapped in a persistent **Global Shell (Top Navbar + Footer)**:

| # | Route | Page Name | Purpose |
|---|---|---|---|
| **1** | `/` | **Home / Analyzer Page** | Primary workspace with a **3-state flow**: `Input` → `Loading` → `Results` |
| **2** | `/history` | **History Page** | Displays the last 20 cached analyses from `GET /api/history` (and local session state), with reopen and clear actions |
| **3** | `/about` | **About / How It Works Page** | Explains the 6-stage verification pipeline, verdict scoring rubric, and system architecture |

---

## 2. How the Frontend Will Be Structured

### Global Shell (Visible on All 3 Pages)
- **Top Sticky Navbar** (`height ~64px`):
  - **Left:** `TruthLens` brand logo/wordmark (clickable link to `/`).
  - **Center / Right:** Navigation links (`Analyze`, `History`, `About`) + **Backend Health Status Indicator** polling `GET /api/health` (`Online` / `Starting up...` / `Offline` + retry).
  - **Mobile:** Collapses nav links into a **Hamburger Menu Button** (`☰`) that opens a slide-down/side drawer.
- **Main Content Container:** Renders the active route (`/`, `/history`, or `/about`).
- **Footer:** Tagline (*"See Through the Noise"*), quick links (`/` and `/about`), and API status/version info.

### Backend Integration & Data Flow
- **`GET /api/health`:** Checked on app load to confirm backend availability (shows a cold-start notice if >5s, or an offline banner with a retry button if unreachable).
- **`POST /api/analyze`:** Sends `{ "input": "<text | headline | URL>" }` and renders the `AnalysisResult` payload (`verdict`, `credibility_score`, `confidence`, `summary`, `red_flags`, `credible_signals`, `manipulation_tactics`, `key_claims`, `reasoning`, `advice`, `domain_info`, `cited_sources`, `corroboration_results`, `article_metadata`, `image_analysis`).
- **`GET /api/history`:** Loads up to 20 recent analyses stored in server memory.
- **`DELETE /api/history`:** Clears the server-side history cache.

### Verdict & Score Color Mapping (from `FRONTEND_API_CONTRACT.md`)
- `Likely Real` (`>= 70`): Green (`#47ff8f`)
- `Misleading` (`45–69`): Amber (`#ff9147`)
- `Mixed` (`25–44`): Yellow (`#e8ff47`)
- `Likely Fake` (`< 25`): Red (`#ff4747`)
- `Unverifiable`: Muted Gray (`#666666`)

---

## 3. Exact Placement of All Frontend Buttons

### A. Global Navbar & Error Banner Buttons (All Pages)

```text
+-----------------------------------------------------------------------+
| [TruthLens Logo]          [Analyze]  [History]  [About]  [● API: OK]  |  <- Desktop
| [TruthLens Logo]                                         [●] [☰ Menu] |  <- Mobile
+-----------------------------------------------------------------------+
```

| Placement Zone | Button / Control | Action |
|---|---|---|
| **Navbar — Top Left** | `TruthLens` Logo | Navigates to `/` (and resets to Input state if clicked on Home) |
| **Navbar — Top Right** | `Analyze` | Navigates to `/` |
| **Navbar — Top Right** | `History` | Navigates to `/history` |
| **Navbar — Top Right** | `About` | Navigates to `/about` |
| **Navbar — Mobile Right** | `☰` Menu Toggle | Opens/closes mobile navigation drawer |
| **Backend Offline Banner** *(top of page, only when `/api/health` fails)* | `Retry Connection` | Re-runs `GET /api/health` |

---

### B. Page 1: Home / Analyzer (`/`) — 3 States

#### State 1: Input State

```text
+-----------------------------------------------------------------------+
|  HERO HEADER: "See Through the Noise" + short subtitle                |
|                                                                       |
|  +-----------------------------------------------------------------+  |
|  | [Clear ✕]  (top-right inside/above box when text is non-empty)  |  |
|  |                                                                 |  |
|  |  Textarea: Paste news article text, headline, or URL...         |  |
|  |                                                                 |  |
|  |  0 chars | Detected: Auto (URL / Claim / Article)               |  |
|  +-----------------------------------------------------------------+  |
|  | Inline validation error (if < 10 chars or empty)                |  |
|  +-----------------------------------------------------------------+  |
|                                                                       |
|  TRY AN EXAMPLE:                                                      |
|  [Try: Fake News]  [Try: Real News]  [Try: Misleading]  [Try: Claim]  |
|                                                                       |
|                      [  Analyze Content  →  ]                         |
+-----------------------------------------------------------------------+
```

| Placement Zone | Button | Action |
|---|---|---|
| **Input Box — Top-Right Corner** | `Clear` (`✕`) | Clears the textarea and any inline validation error |
| **Below Input Box — Example Row (Left-to-Right)** | `Try: Fake News` | Pre-fills the textarea with the Likely Fake sample from `FRONTEND_API_CONTRACT.md` |
| **Below Input Box — Example Row** | `Try: Real News` | Pre-fills the textarea with the Likely Real sample |
| **Below Input Box — Example Row** | `Try: Misleading` | Pre-fills the textarea with the Misleading sample |
| **Below Input Box — Example Row** | `Try: Claim` | Pre-fills the textarea with the Short Claim sample |
| **Bottom Center / Right of Input Card (Primary CTA)** | `Analyze Content` | Validates input, transitions to **Loading State**, and calls `POST /api/analyze` |

---

#### State 2: Loading State (While `POST /api/analyze` is running)

```text
+-----------------------------------------------------------------------+
|                     [ Animated Loading Visual ]                       |
|                "Fetching article..." / "Analyzing content..."         |
|           Step Tracker: [1. Extract] -> [2. AI] -> [3. Search]        |
|                                                                       |
|              (If >25s timeout: [ Retry ]  [ Cancel / Back ])          |
+-----------------------------------------------------------------------+
```

| Placement Zone | Button | Action |
|---|---|---|
| **Below Progress Tracker** | `Cancel` | Aborts the current request view and returns to **Input State** |
| **Timeout / Error Card** *(only if request fails or exceeds ~25s)* | `Retry Analysis` | Re-submits the same input to `POST /api/analyze` |
| **Timeout / Error Card** | `Edit Input` | Returns to **Input State** with the previous text preserved |

---

#### State 3: Results Dashboard

```text
+-----------------------------------------------------------------------+
| [← Analyze Another]           [Badge: URL / Short Claim]  [Copy JSON] |
+-----------------------------------------------------------------------+
| VERDICT BANNER:  "LIKELY FAKE"   |   Credibility Score: 12 / 100      |
|                  Confidence: High |   Time: 4,312 ms                  |
+-----------------------------------------------------------------------+
| ARTICLE INFO BAR (only if article_metadata != null):                  |
| Title | Domain | Date                       [Open Original Article ↗] |
+-----------------------------------------------------------------------+
| SUMMARY CARD (summary) & ADVICE CALLOUT (advice)                      |
+----------------------------------+------------------------------------+
| RED FLAGS (red_flags)            | CREDIBLE SIGNALS (credible_signals) |
+----------------------------------+------------------------------------+
| MANIPULATION TACTICS             | KEY CLAIMS (key_claims)            |
+----------------------------------+------------------------------------+
| DETAILED AI REASONING (reasoning)                                     |
+-----------------------------------------------------------------------+
| WEB CORROBORATION ACCORDIONS (corroboration_results)                  |
|  ▸ Claim 1: "Vaccines contain microchips"   [Expand / Collapse ▾]     |
|     └─ Fact-check result title              [Visit Source ↗]          |
+-----------------------------------------------------------------------+
| SOURCE & DOMAIN CREDIBILITY (domain_info + cited_sources)             |
| (Only shown when non-null / non-empty)                                |
+-----------------------------------------------------------------------+
```

| Placement Zone | Button | Action |
|---|---|---|
| **Results Top Action Bar — Left** | `← Analyze Another` | Resets dashboard and returns to **Input State** |
| **Results Top Action Bar — Right** | `Copy Report` / `Share Summary` | Copies verdict, score, summary, and reasoning to clipboard |
| **Article Metadata Bar — Right** *(if `input_type === "URL"`)* | `Open Original Article ↗` | Opens the analyzed URL in a new tab |
| **Corroboration Card — Each Claim Row Header** | `Expand / Collapse` (`▾`) | Toggles visibility of the web search results for that claim |
| **Corroboration Card — Inside Expanded Row** | `Source Link ↗` (each result card/button) | Opens the corroborating fact-check URL in a new tab |
| **Results Bottom Action Bar** | `View History` | Navigates to `/history` |

---

### C. Page 2: History Page (`/history`)

```text
+-----------------------------------------------------------------------+
| ANALYSIS HISTORY (Last 20)        [Refresh ↻]    [Clear History 🗑]   |
+-----------------------------------------------------------------------+
| Filter Bar: [All] [Likely Real] [Misleading] [Mixed] [Likely Fake]    |
+-----------------------------------------------------------------------+
|  ┌─────────────────────────────────────────────────────────────────┐  |
|  │ [Verdict Badge]  Score: 12/100   |  Timestamp  |  Type          │  |
|  │ Summary snippet...                                              │  |
|  │                                          [View Full Report →]   │  |
|  └─────────────────────────────────────────────────────────────────┘  |
+-----------------------------------------------------------------------+
```

| Placement Zone | Button | Action |
|---|---|---|
| **Page Header — Top Right** | `Refresh` (`↻`) | Re-fetches `GET /api/history` |
| **Page Header — Top Right** | `Clear History` | Calls `DELETE /api/history` (with confirmation) and clears local history state |
| **Filter Toolbar — Above List** | Verdict Filter Chips (`All`, `Likely Real`, `Misleading`, `Mixed`, `Likely Fake`, `Unverifiable`) | Filters displayed history cards client-side |
| **Each History Card — Bottom Right (or full card click)** | `View Full Report →` | Loads that cached `AnalysisResult` into context and navigates to `/` in **Results State** (no re-fetch needed) |
| **Empty State (when 0 items)** | `Analyze Something Now` | Navigates to `/` |

---

### D. Page 3: About / How It Works Page (`/about`)

```text
+-----------------------------------------------------------------------+
| HOW TRUTHLENS WORKS                                                   |
| 6-Stage Pipeline Cards (Input -> Extract -> Pre-check -> AI -> Search |
|                         -> Source Rating)                             |
|                                                                       |
| Verdict & Credibility Scoring Rubric (0-100 scale)                    |
|                                                                       |
|                     [ Try the Analyzer Now → ]                        |
+-----------------------------------------------------------------------+
```

| Placement Zone | Button | Action |
|---|---|---|
| **Bottom CTA Section — Center** | `Try the Analyzer Now →` | Navigates to `/` |

---

## 4. Summary

- **Total Pages:** **3 routes** (`/`, `/history`, `/about`), with `/` handling **3 internal states** (`Input`, `Loading`, `Results`).
- **Button Placement Logic:**
  1. **Navigation & API health controls** stay pinned in the **top navbar**.
  2. **Input actions** (`Clear`, 4 `Try:` example pills, and the primary `Analyze Content` button) are grouped directly around the textarea on `/`.
  3. **Result actions** (`← Analyze Another`, `Copy Report`, accordion toggles, and external source links) sit cleanly at the top bar and inline within their respective evidence cards.
  4. **Archive controls** (`Refresh`, `Clear History`, verdict filter chips, and `View Full Report →`) live in the `/history` header and cards.
