import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  buildReportSummaryText,
  extractDomainFromUrl,
  formatInputTypeBadge,
  formatTimestamp,
  getScoreBarClass,
  getVerdictMeta,
  isHttpUrl,
} from '../../utils/verdicts';

function getDomainRatingClass(rating) {
  const lower = (rating || '').toLowerCase();
  if (lower.includes('misinformation') || lower.includes('questionable') || lower.includes('low')) {
    return 'text-verdict-fake-text';
  }
  if (lower.includes('credible') || lower.includes('high')) {
    return 'text-verdict-real-text';
  }
  return 'text-on-surface';
}

function getManipulationBadgeClass(level) {
  const lower = (level || '').toLowerCase();
  if (lower === 'high') return 'bg-verdict-fake text-on-verdict-fake';
  if (lower === 'medium') return 'bg-verdict-misleading text-on-verdict-misleading';
  return 'bg-verdict-real text-on-verdict-real';
}

export default function ResultsDashboard({ result, onAnalyzeAnother }) {
  const [copied, setCopied] = useState(false);
  const [openAccordions, setOpenAccordions] = useState(() => new Set([0]));

  const rawScore =
    result && Number.isFinite(result.credibility_score) ? result.credibility_score : 0;
  const clampedScore = Math.max(0, Math.min(100, rawScore));

  const [displayScore, setDisplayScore] = useState(clampedScore);
  const [barReady, setBarReady] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplayScore(clampedScore);
      setBarReady(true);
      return;
    }

    setBarReady(false);
    const barRaf = requestAnimationFrame(() => setBarReady(true));

    let animFrame = 0;
    const duration = 650;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(clampedScore * eased));
      if (progress < 1) {
        animFrame = requestAnimationFrame(tick);
      }
    }

    animFrame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(barRaf);
      cancelAnimationFrame(animFrame);
    };
  }, [clampedScore, result?.analysis_id]);

  if (!result) return null;

  const verdictMeta = getVerdictMeta(result.verdict);
  const barClass = getScoreBarClass(clampedScore, result.verdict);

  const redFlags = Array.isArray(result.red_flags) ? result.red_flags : [];
  const credibleSignals = Array.isArray(result.credible_signals) ? result.credible_signals : [];
  const manipulationTactics = Array.isArray(result.manipulation_tactics)
    ? result.manipulation_tactics
    : [];
  const keyClaims = Array.isArray(result.key_claims) ? result.key_claims : [];
  const corroborations = Array.isArray(result.corroboration_results)
    ? result.corroboration_results
    : [];
  const citedSources = Array.isArray(result.cited_sources) ? result.cited_sources : [];
  const imageAnalysis = Array.isArray(result.image_analysis) ? result.image_analysis : [];
  const mlPrediction =
    result.ml_prediction && typeof result.ml_prediction === 'object'
      ? result.ml_prediction
      : null;

  const hasArticleMetadata = Boolean(
    result.article_metadata &&
      (result.article_metadata.title ||
        result.article_metadata.domain ||
        result.article_metadata.date)
  );
  const articleUrl = isHttpUrl(result.source_url)
    ? result.source_url
    : result.article_metadata?.domain
      ? `https://${result.article_metadata.domain}`
      : null;

  const hasDomainSection = Boolean(result.domain_info || citedSources.length > 0);

  async function handleCopyReport() {
    const text = buildReportSummaryText(result);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard permissions are restricted
    }
  }

  function toggleAccordion(index) {
    setOpenAccordions((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }

  return (
    <div className="max-w-6xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        {onAnalyzeAnother ? (
          <button
            type="button"
            onClick={onAnalyzeAnother}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant font-body text-label-lg hover:bg-surface-container-low transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              arrow_back
            </span>
            <span>Analyze Another</span>
          </button>
        ) : (
          <Link
            to="/"
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant font-body text-label-lg hover:bg-surface-container-low transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              arrow_back
            </span>
            <span>Analyze Another</span>
          </Link>
        )}

        <div className="flex items-center gap-gutter-sm">
          <span className="px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant font-label text-label-md text-on-surface">
            {formatInputTypeBadge(result.input_type)}
          </span>
          <button
            type="button"
            onClick={handleCopyReport}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant font-body text-label-lg hover:bg-surface-container-low transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              {copied ? 'check' : 'content_copy'}
            </span>
            <span>{copied ? 'Copied Summary' : 'Copy Report'}</span>
          </button>
        </div>
      </div>

      {/* Verdict Banner */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg md:p-gutter-xl grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-center animate-fade-up">
        <div className="md:col-span-7 flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm flex-wrap">
            <span
              role="status"
              className={`inline-flex items-center px-3 py-1 rounded-full font-label text-label-md uppercase ${verdictMeta.badgeClass}`}
            >
              {verdictMeta.label}
            </span>
            {result.confidence && (
              <span className="font-label text-label-md text-on-surface-variant">
                Confidence: {result.confidence}
              </span>
            )}
            {Number.isFinite(result.processing_time_ms) && (
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                Time: {result.processing_time_ms.toLocaleString()} ms
              </span>
            )}
            {result.timestamp && (
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                {formatTimestamp(result.timestamp)}
              </span>
            )}
          </div>
          <h1 className="font-headline text-headline-md text-on-surface text-balance">
            {result.article_metadata?.title || verdictMeta.description}
          </h1>
          {result.analysis_id && (
            <span className="font-label text-label-sm text-on-surface-variant">
              ID: {result.analysis_id}
            </span>
          )}
        </div>

        <div className="md:col-span-5 md:border-l md:border-outline-variant md:pl-gutter-xl flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface-variant uppercase">
            Credibility Score
          </span>
          <div className="flex items-baseline gap-gutter-sm">
            <span className="font-display text-display-md text-on-surface tabular-nums">
              {displayScore}
            </span>
            <span className="font-label text-label-lg text-on-surface-variant tabular-nums">
              / 100
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-surface-container-low overflow-hidden">
            <div
              className={`h-full ${barClass} rounded-full transition-all duration-700 ease-out`}
              style={{ width: barReady ? `${clampedScore}%` : '0%' }}
            />
          </div>
        </div>
      </section>

      {/* Pipeline Error / Degraded Service Callout */}
      {(result.reasoning?.startsWith('Pipeline error:') ||
        result.reasoning?.startsWith('Both AI analysis providers returned errors')) && (
        <section
          role="alert"
          className="bg-surface-container-low border border-outline-variant rounded-lg px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"
        >
          <div className="flex items-start gap-gutter-sm">
            <span
              className="material-symbols-outlined text-verdict-fake-text text-title-md shrink-0"
              aria-hidden="true"
            >
              warning
            </span>
            <p className="font-body text-body-md text-on-surface">
              {result.advice ||
                'The backend could not complete full analysis for this input. Try pasting the article text directly.'}
            </p>
          </div>
          {onAnalyzeAnother && (
            <button
              type="button"
              onClick={onAnalyzeAnother}
              className="px-3 py-1.5 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90"
            >
              Try Again
            </button>
          )}
        </section>
      )}

      {/* Article Metadata Bar */}
      {hasArticleMetadata && (
        <section className="bg-surface-container-low border border-outline-variant rounded-lg px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            {result.article_metadata.title && (
              <span className="font-title text-title-md text-on-surface">
                {result.article_metadata.title}
              </span>
            )}
            {result.article_metadata.domain && (
              <span className="font-label text-label-md text-on-surface-variant">
                {result.article_metadata.domain}
              </span>
            )}
            {result.article_metadata.date && (
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                {result.article_metadata.date}
              </span>
            )}
          </div>
          {articleUrl && (
            <a
              href={articleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-label-md hover:bg-surface-container transition-colors duration-state-change"
            >
              <span>Open Original Article</span>
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                open_in_new
              </span>
            </a>
          )}
        </section>
      )}

      {/* Summary & Advice Row */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-stretch">
        <article className="md:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-sm h-full">
          <h2 className="font-label text-label-md text-on-surface-variant uppercase">
            Summary
          </h2>
          <p className="font-body text-body-lg text-on-surface text-pretty">
            {result.summary}
          </p>
        </article>
        <aside className="md:col-span-4 bg-surface-container-low border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-sm h-full">
          <h2 className="font-label text-label-md text-on-surface-variant uppercase">
            Reader Advice
          </h2>
          <p className="font-body text-body-md text-on-surface text-pretty">
            {result.advice || 'Cross-check with primary sources before sharing.'}
          </p>
        </aside>
      </section>

      {/* Red Flags vs Credible Signals */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
        <article className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md h-full">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-on-surface">Red Flags</h2>
            <span
              className={`px-2 py-0.5 rounded-full font-label text-label-md tabular-nums ${
                redFlags.length > 0
                  ? 'bg-verdict-fake text-on-verdict-fake'
                  : 'bg-surface-container-low text-on-surface-variant'
              }`}
            >
              {redFlags.length}
            </span>
          </div>
          {redFlags.length > 0 ? (
            <ul className="flex flex-col gap-gutter-sm font-body text-body-md text-on-surface-variant">
              {redFlags.map((flag, idx) => (
                <li key={idx} className="flex items-start gap-gutter-sm">
                  <span
                    className="material-symbols-outlined text-verdict-fake-text text-title-md shrink-0"
                    aria-hidden="true"
                  >
                    error
                  </span>
                  <span>{flag}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="font-body text-body-md text-on-surface-variant">
              No red flags detected.
            </p>
          )}
        </article>

        <article className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md h-full">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-on-surface">Credible Signals</h2>
            <span
              className={`px-2 py-0.5 rounded-full font-label text-label-md tabular-nums ${
                credibleSignals.length > 0
                  ? 'bg-verdict-real text-on-verdict-real'
                  : 'bg-surface-container-low text-on-surface-variant'
              }`}
            >
              {credibleSignals.length}
            </span>
          </div>
          {credibleSignals.length > 0 ? (
            <ul className="flex flex-col gap-gutter-sm font-body text-body-md text-on-surface-variant">
              {credibleSignals.map((signal, idx) => (
                <li key={idx} className="flex items-start gap-gutter-sm">
                  <span
                    className="material-symbols-outlined text-verdict-real-text text-title-md shrink-0"
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                  <span>{signal}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="font-body text-body-md text-on-surface-variant">
              No credible signals detected.
            </p>
          )}
        </article>
      </section>

      {/* Manipulation Tactics vs Key Claims */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
        <article
          className={`bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md h-full ${
            keyClaims.length === 0 ? 'md:col-span-2' : ''
          }`}
        >
          <h2 className="font-title text-title-md text-on-surface">Manipulation Tactics</h2>
          {manipulationTactics.length > 0 ? (
            <div className="flex flex-wrap gap-gutter-sm">
              {manipulationTactics.map((tactic, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant font-label text-label-md text-on-surface"
                >
                  {tactic}
                </span>
              ))}
            </div>
          ) : (
            <p className="font-body text-body-md text-on-surface-variant">
              No manipulation tactics detected.
            </p>
          )}
        </article>

        {keyClaims.length > 0 && (
          <article className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md h-full">
            <h2 className="font-title text-title-md text-on-surface">Key Claims Extracted</h2>
            <ul className="flex flex-col gap-gutter-sm font-body text-body-md text-on-surface-variant">
              {keyClaims.map((claim, idx) => (
                <li key={idx}>• {claim}</li>
              ))}
            </ul>
          </article>
        )}
      </section>

      {/* Detailed AI Reasoning */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-sm">
        <h2 className="font-title text-title-md text-on-surface">Detailed AI Reasoning</h2>
        <p className="font-body text-body-md text-on-surface-variant max-w-prose text-pretty">
          {result.reasoning}
        </p>
      </section>

      {/* Trained ML Classifier Signal */}
      {mlPrediction && (
        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-title text-title-md text-on-surface">
                Trained ML Classifier (TF-IDF + Logistic Regression)
              </h2>
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                Trained on {(mlPrediction.training_samples || 0).toLocaleString()} articles · Holdout
                accuracy {Math.round((mlPrediction.model_accuracy || 0) * 1000) / 10}%
              </span>
            </div>
            <span
              className={`px-3 py-1 rounded-full font-label text-label-md uppercase ${
                mlPrediction.label === 'Likely Real'
                  ? 'bg-verdict-real text-on-verdict-real'
                  : mlPrediction.label === 'Likely Fake'
                    ? 'bg-verdict-fake text-on-verdict-fake'
                    : 'bg-verdict-mixed text-on-verdict-mixed'
              }`}
            >
              ML: {mlPrediction.label}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between font-label text-label-md tabular-nums">
              <span className="text-verdict-real-text">
                Real: {Math.round((mlPrediction.real_probability || 0) * 100)}%
              </span>
              <span className="text-verdict-fake-text">
                Fake: {Math.round((mlPrediction.fake_probability || 0) * 100)}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-verdict-fake/30 overflow-hidden flex">
              <div
                className="h-full bg-verdict-real transition-all duration-700 ease-out"
                style={{
                  width: `${Math.round((mlPrediction.real_probability || 0) * 100)}%`,
                }}
              />
            </div>
          </div>

          {Array.isArray(mlPrediction.top_signals) && mlPrediction.top_signals.length > 0 && (
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant uppercase">
                Top Weighted N-Gram Signals in Text
              </span>
              <div className="flex flex-wrap gap-gutter-xs">
                {mlPrediction.top_signals.map((sig, idx) => (
                  <span
                    key={idx}
                    className={`px-2.5 py-1 rounded-full border font-label text-label-md ${
                      sig.direction === 'real'
                        ? 'bg-surface-container-low border-outline-variant text-verdict-real-text'
                        : 'bg-surface-container-low border-outline-variant text-verdict-fake-text'
                    }`}
                  >
                    {sig.term} ({sig.direction === 'real' ? '+real' : '+fake'})
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Web Corroboration Accordions */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-md text-on-surface">Web Corroboration</h2>

        {corroborations.length === 0 ? (
          <p className="font-body text-body-md text-on-surface-variant">
            No corroborating sources found for these claims.
          </p>
        ) : (
          corroborations.map((item, idx) => {
            const isOpen = openAccordions.has(idx);
            const itemResults = Array.isArray(item.results) ? item.results : [];

            return (
              <div
                key={idx}
                className="border border-outline-variant rounded-md overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleAccordion(idx)}
                  className="w-full px-gutter-md py-3 bg-surface-container-low flex items-center justify-between gap-gutter-sm text-left"
                >
                  <span className="font-body text-label-lg text-on-surface">
                    Claim {idx + 1}: &ldquo;{item.claim}&rdquo;
                  </span>
                  <span
                    className={`material-symbols-outlined text-on-surface-variant transition-transform duration-state-change ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  >
                    expand_more
                  </span>
                </button>

                {isOpen && (
                  <div className="divide-y divide-outline-variant border-t border-outline-variant bg-surface-container-lowest">
                    {itemResults.length === 0 ? (
                      <div className="p-gutter-md font-body text-body-md text-on-surface-variant">
                        No matching search results returned for this claim.
                      </div>
                    ) : (
                      itemResults.map((res, rIdx) => (
                        <div
                          key={rIdx}
                          className="p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
                        >
                          <div className="flex flex-col gap-gutter-xs">
                            <span className="font-title text-title-md text-on-surface">
                              {res.title || extractDomainFromUrl(res.url)}
                            </span>
                            <span className="font-label text-label-md text-on-surface-variant">
                              {extractDomainFromUrl(res.url)}
                              {res.snippet ? ` · ${res.snippet}` : ''}
                            </span>
                          </div>
                          {isHttpUrl(res.url) && (
                            <a
                              href={res.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-md bg-surface-container-low text-on-surface border border-outline-variant font-label text-label-md hover:bg-surface-container shrink-0"
                            >
                              <span>Source Link</span>
                              <span
                                className="material-symbols-outlined text-body-md"
                                aria-hidden="true"
                              >
                                open_in_new
                              </span>
                            </a>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>

      {/* Source & Domain Credibility */}
      {hasDomainSection && (
        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-md text-on-surface">
            Source &amp; Domain Credibility
          </h2>

          {result.domain_info && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              <div className="p-gutter-md rounded-md bg-surface-container-low">
                <span className="font-label text-label-md text-on-surface-variant uppercase block">
                  Domain
                </span>
                <span className="font-title text-title-md text-on-surface">
                  {result.domain_info.domain}
                </span>
              </div>
              <div className="p-gutter-md rounded-md bg-surface-container-low">
                <span className="font-label text-label-md text-on-surface-variant uppercase block">
                  Trust Tier
                </span>
                <span
                  className={`font-title text-title-md ${getDomainRatingClass(
                    result.domain_info.rating
                  )}`}
                >
                  {result.domain_info.rating}
                </span>
              </div>
              <div className="p-gutter-md rounded-md bg-surface-container-low">
                <span className="font-label text-label-md text-on-surface-variant uppercase block">
                  Bias / Cited Sources
                </span>
                <span className="font-title text-title-md text-on-surface tabular-nums">
                  {result.domain_info.bias} · {citedSources.length} cited
                </span>
              </div>
            </div>
          )}

          {citedSources.length > 0 && (
            <div className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-md text-on-surface-variant uppercase">
                Cited Sources ({citedSources.length})
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-sm">
                {citedSources.map((src, idx) => (
                  <div
                    key={idx}
                    className="p-gutter-md rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-gutter-xs"
                  >
                    <span className="font-title text-title-md text-on-surface">
                      {src.domain}
                    </span>
                    <span className="font-label text-label-md text-on-surface-variant">
                      <span className={getDomainRatingClass(src.rating)}>{src.rating}</span> ·{' '}
                      {src.bias}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Image Analysis (for URL articles containing extracted images) */}
      {imageAnalysis.length > 0 && (
        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-on-surface">
              Image Verification
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-surface-container-low text-on-surface font-label text-label-md tabular-nums">
              {imageAnalysis.length}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {imageAnalysis.map((img, idx) => {
              if (typeof img === 'string') {
                return (
                  <div
                    key={idx}
                    className="p-gutter-md rounded-md bg-surface-container-low border border-outline-variant font-body text-body-md text-on-surface-variant"
                  >
                    {img}
                  </div>
                );
              }
              const flags = Array.isArray(img?.credibility_flags) ? img.credibility_flags : [];
              const signals = Array.isArray(img?.credible_signals) ? img.credible_signals : [];
              return (
                <article
                  key={idx}
                  className="p-gutter-md rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-gutter-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <div className="flex flex-wrap items-center gap-gutter-xs">
                      <span className="px-2.5 py-0.5 rounded-full bg-surface-container-lowest border border-outline-variant font-label text-label-md uppercase text-on-surface">
                        {img?.image_type || 'image'}
                      </span>
                      {img?.contains_text && (
                        <span className="px-2.5 py-0.5 rounded-full bg-surface-container-lowest border border-outline-variant font-label text-label-md text-on-surface-variant">
                          Contains Text
                        </span>
                      )}
                    </div>
                    {img?.manipulation_likelihood && (
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-label text-label-md uppercase ${getManipulationBadgeClass(
                          img.manipulation_likelihood
                        )}`}
                      >
                        Risk: {img.manipulation_likelihood}
                      </span>
                    )}
                  </div>

                  {isHttpUrl(img?.image_url) && (
                    <a
                      href={img.image_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded bg-surface-container-lowest border border-outline-variant overflow-hidden"
                    >
                      <img
                        src={img.image_url}
                        alt={img.summary || `Analyzed article image ${idx + 1}`}
                        loading="lazy"
                        className="w-full max-h-48 object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </a>
                  )}

                  {img?.summary && (
                    <p className="font-body text-body-md text-on-surface">{img.summary}</p>
                  )}

                  {flags.length > 0 && (
                    <ul className="flex flex-col gap-1 font-body text-body-md text-verdict-fake-text">
                      {flags.map((flag, fIdx) => (
                        <li key={fIdx}>• {flag}</li>
                      ))}
                    </ul>
                  )}

                  {signals.length > 0 && (
                    <ul className="flex flex-col gap-1 font-body text-body-md text-verdict-real-text">
                      {signals.map((sig, sIdx) => (
                        <li key={sIdx}>• {sig}</li>
                      ))}
                    </ul>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Bottom Action Bar */}
      <div className="flex justify-end">
        <Link
          to="/history"
          className="inline-flex items-center gap-gutter-sm px-gutter-lg py-2.5 rounded-md bg-primary text-on-primary font-body text-label-lg hover:opacity-90 transition-opacity duration-state-change"
        >
          <span>View History</span>
          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
            arrow_forward
          </span>
        </Link>
      </div>
    </div>
  );
}
