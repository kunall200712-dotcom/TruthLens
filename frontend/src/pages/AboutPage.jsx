import { Link } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import { useAnalysis } from '../context/analysisContextStore';
import { VERDICT_META } from '../utils/verdicts';

const PIPELINE_STAGES = [
  {
    stage: 'Stage 1 · Input',
    title: 'Type Detection',
    description:
      'Classifies raw input as a URL, short claim (<150 chars), or full article body (up to 50,000 chars).',
  },
  {
    stage: 'Stage 2 · Extract',
    title: 'Article, Metadata & Images',
    description:
      'Extracts article text via Trafilatura/BeautifulSoup, publication date, domain, and up to 3 article images.',
  },
  {
    stage: 'Stage 3 · Pre-check',
    title: 'Domain & Length Screening',
    description:
      'Checks domains against known misinformation and credibility datasets, applying score overrides for flagged fake sites.',
  },
  {
    stage: 'Stage 4 · AI & Vision',
    title: 'Claim, Framing & Image Analysis',
    description:
      'Uses Groq Llama (with Cohere Command R fallback) to score credibility, extract claims, and inspect article images.',
  },
  {
    stage: 'Stage 5 · Search',
    title: 'Live Web Corroboration',
    description:
      'Queries Serper Google Search (with DuckDuckGo fallback) across key extracted claims concurrently.',
  },
  {
    stage: 'Stage 6 · Source Rating',
    title: 'Cited Sources & Final Report',
    description:
      'Evaluates URLs cited inside the text against the credibility database and caches the last 20 reports.',
  },
];

const RUBRIC_ORDER = [
  { name: 'Likely Real', range: '70 – 100' },
  { name: 'Misleading', range: '31 – 69' },
  { name: 'Mixed', range: '45 – 75' },
  { name: 'Likely Fake', range: '0 – 30 (≤20 fake domain)' },
  { name: 'Unverifiable', range: '40 – 65 / N/A' },
];

export default function AboutPage() {
  const { setCurrentResult, health } = useAnalysis();
  const providers = health.providers;

  return (
    <Layout onBrandClick={() => setCurrentResult(null)}>
      <div className="max-w-6xl w-full mx-auto px-gutter-lg py-section flex flex-col gap-section">
        {/* Page Header */}
        <section className="flex flex-col items-center text-center gap-gutter-md animate-fade-up">
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface uppercase tracking-wider text-balance">
            HOW TRUTHLENS WORKS
          </h1>
          <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
            Every submission passes through a deterministic 6-stage verification pipeline combining
            content extraction, linguistic pre-checks, AI reasoning, and live web corroboration.
          </p>
        </section>

        {/* 6-Stage Pipeline Grid */}
        <section className="flex flex-col gap-gutter-lg">
          <h2 className="font-headline text-headline-md text-on-surface">
            6-Stage Verification Pipeline
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {PIPELINE_STAGES.map((item, idx) => (
              <article
                key={item.stage}
                style={{ animationDelay: `${idx * 60}ms` }}
                className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-sm h-full animate-fade-up transition-all duration-state-change hover:-translate-y-0.5 hover:border-outline"
              >
                <span className="font-label text-label-md text-on-surface-variant uppercase">
                  {item.stage}
                </span>
                <h3 className="font-title text-title-md text-on-surface">{item.title}</h3>
                <p className="font-body text-body-md text-on-surface-variant text-pretty">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Verdict & Credibility Scoring Rubric */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-on-surface">
              Verdict &amp; Credibility Scoring Rubric
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Scores map deterministically to five verdict categories defined in the TruthLens API
              contract.
            </p>
          </div>

          <div className="divide-y divide-outline-variant">
            {RUBRIC_ORDER.map((entry) => {
              const meta = VERDICT_META[entry.name];
              return (
                <div
                  key={entry.name}
                  className="py-3 flex flex-wrap items-center justify-between gap-gutter-md"
                >
                  <div className="flex flex-wrap items-center gap-gutter-md">
                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-full font-label text-label-md uppercase ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    <span className="font-body text-body-md text-on-surface">
                      {meta.description}
                    </span>
                  </div>
                  <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                    {entry.range}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Live Backend Capabilities (from GET /api/health) */}
        {providers && (
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-on-surface">
              Connected Backend Capabilities
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
              {[
                { label: 'Trained ML Classifier', active: providers.ml_model },
                { label: 'Groq AI (Primary)', active: providers.groq },
                { label: 'Cohere AI (Fallback)', active: providers.cohere },
                {
                  label: providers.serper ? 'Serper Web Search' : 'DuckDuckGo Fallback',
                  active: providers.serper || providers.duckduckgo_fallback,
                },
                { label: 'URL Image Analysis', active: providers.image_analysis },
              ].map((item) => (
                <div
                  key={item.label}
                  className="p-gutter-md rounded-md bg-surface-container-low border border-outline-variant flex items-center justify-between gap-gutter-sm"
                >
                  <span className="font-body text-body-md text-on-surface">{item.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-label text-label-md uppercase ${
                      item.active
                        ? 'bg-verdict-real text-on-verdict-real'
                        : 'bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {item.active ? 'Ready' : 'Off'}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Bottom CTA Section */}
        <section className="flex flex-col items-center text-center gap-gutter-md pb-gutter-lg">
          <Link
            to="/"
            onClick={() => setCurrentResult(null)}
            className="group inline-flex items-center gap-gutter-sm pl-2 pr-gutter-lg py-2.5 rounded-md bg-primary text-on-primary font-body text-label-lg hover:opacity-90 transition-all duration-state-change active:scale-[0.98]"
          >
            <span
              className="inline-flex items-center justify-center w-7 h-7 rounded-sm bg-accent text-on-primary transition-transform duration-state-change group-hover:translate-x-0.5"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-body-md">arrow_forward</span>
            </span>
            <span>Try the Analyzer Now</span>
          </Link>
        </section>
      </div>
    </Layout>
  );
}
