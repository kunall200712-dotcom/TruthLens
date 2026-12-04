import { getApiBaseUrl } from '../services/api';

export default function AboutPage() {
  const docsUrl = `${getApiBaseUrl()}/docs`;

  return (
    <main
      id="about"
      className="flex-1 w-full max-w-6xl mx-auto px-gutter-md sm:px-gutter-lg pt-12 pb-20 flex flex-col gap-10 animate-surface-enter"
    >
      {/* Page Header */}
      <section className="max-w-2xl flex flex-col gap-3">
        <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-light-on-surface text-balance">
          How TruthLens Evaluates Claims &amp; Sources
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
          Every submission passes through a four-stage forensic pipeline combining statistical machine learning, domain reputation checks, live web corroboration, and structured LLM reasoning.
        </p>
      </section>

      {/* 4-Stage Pipeline Grid */}
      <section
        aria-label="Verification pipeline stages"
        className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch"
      >
        <article className="h-full rounded-lg bg-light-surface-bright border border-light-outline-variant p-6 flex flex-col gap-2.5">
          <div className="flex items-center gap-3">
            <span
              className="inline-flex items-center justify-center w-9 h-9 shrink-0 rounded bg-light-primary-container text-light-on-primary-container"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-title-md">manage_search</span>
            </span>
            <h2 className="font-title text-title-md sm:text-title-lg text-light-on-surface">
              1. Content &amp; Domain Extraction
            </h2>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Auto-detects URLs, short claims, or full articles. Fetches clean article body, publication timestamps, and domain-level credibility ratings.
          </p>
        </article>

        <article className="h-full rounded-lg bg-light-surface-bright border border-light-outline-variant p-6 flex flex-col gap-2.5">
          <div className="flex items-center gap-3">
            <span
              className="inline-flex items-center justify-center w-9 h-9 shrink-0 rounded bg-light-secondary-container text-light-on-secondary-container"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-title-md">psychology</span>
            </span>
            <h2 className="font-title text-title-md sm:text-title-lg text-light-on-surface">
              2. TF-IDF + Logistic Regression
            </h2>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Scores linguistic features against 46,000 labeled news articles (98.0% validation accuracy) and surfaces the exact weighted n-grams driving the score.
          </p>
        </article>

        <article className="h-full rounded-lg bg-light-surface-bright border border-light-outline-variant p-6 flex flex-col gap-2.5">
          <div className="flex items-center gap-3">
            <span
              className="inline-flex items-center justify-center w-9 h-9 shrink-0 rounded bg-light-tertiary-container text-light-on-tertiary-container"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-title-md">public</span>
            </span>
            <h2 className="font-title text-title-md sm:text-title-lg text-light-on-surface">
              3. Live Web Corroboration
            </h2>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Extracts verifiable factual assertions and queries independent news wires, primary datasets, and fact-check repositories for corroborating snippets.
          </p>
        </article>

        <article className="h-full rounded-lg bg-light-surface-bright border border-light-outline-variant p-6 flex flex-col gap-2.5">
          <div className="flex items-center gap-3">
            <span
              className="inline-flex items-center justify-center w-9 h-9 shrink-0 rounded bg-light-surface-container text-light-on-surface"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-title-md">shield</span>
            </span>
            <h2 className="font-title text-title-md sm:text-title-lg text-light-on-surface">
              4. Verdict &amp; Manipulation Synthesis
            </h2>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Combines all signals into a calibrated 0–100 credibility score, flagging emotional manipulation tactics, missing attribution, and recommended reader actions.
          </p>
        </article>
      </section>

      {/* Verdict Rubric & API Reference */}
      <section
        aria-label="Verdict rubric and API endpoints"
        className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch"
      >
        <article className="h-full rounded-lg bg-light-surface-bright border border-light-outline-variant p-6 flex flex-col gap-4">
          <h2 className="font-title text-title-lg text-light-on-surface">Verdict Scale</h2>
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full bg-verdict-real-container text-on-verdict-real-container">
                <span className="font-label text-label-md">Likely Real</span>
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant text-right">
                75 – 100 • Corroborated &amp; factual
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full bg-verdict-mixed-container text-on-verdict-mixed-container">
                <span className="font-label text-label-md">Mixed</span>
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant text-right">
                50 – 74 • Partial or unverified context
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full bg-verdict-misleading-container text-on-verdict-misleading-container">
                <span className="font-label text-label-md">Misleading</span>
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant text-right">
                30 – 49 • Distorted framing or stats
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full bg-verdict-fake-container text-on-verdict-fake-container">
                <span className="font-label text-label-md">Likely Fake</span>
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant text-right">
                0 – 29 • Fabricated or debunked
              </span>
            </div>
          </div>
        </article>

        <article className="h-full rounded-lg bg-light-surface-bright border border-light-outline-variant p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-title-lg text-light-on-surface">
              FastAPI Backend Endpoints
            </h2>
            <a
              href={docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-mono-sm text-light-primary hover:underline"
            >
              <span>/docs</span>
              <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                open_in_new
              </span>
            </a>
          </div>
          <ul className="flex flex-col gap-3">
            <li className="flex items-center justify-between gap-2 rounded bg-light-surface-container px-3.5 py-2.5">
              <span className="font-mono text-mono-md text-light-on-surface">POST /api/analyze</span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Run full pipeline
              </span>
            </li>
            <li className="flex items-center justify-between gap-2 rounded bg-light-surface-container px-3.5 py-2.5">
              <span className="font-mono text-mono-md text-light-on-surface">GET /api/health</span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Provider readiness
              </span>
            </li>
            <li className="flex items-center justify-between gap-2 rounded bg-light-surface-container px-3.5 py-2.5">
              <span className="font-mono text-mono-md text-light-on-surface">GET /api/history</span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Session cache list
              </span>
            </li>
          </ul>
        </article>
      </section>
    </main>
  );
}
