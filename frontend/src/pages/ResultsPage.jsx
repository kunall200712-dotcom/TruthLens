import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import CredibilityGauge from '../components/CredibilityGauge';
import { useTruthLens } from '../context/truthLensStore';
import { getHistoryItem } from '../services/api';
import {
  buildSummaryClipboardText,
  formatInputType,
  formatProcessingTime,
  getDomainRatingBadge,
  getVerdictStyle,
} from '../utils/verdicts';

export default function ResultsPage() {
  const { id } = useParams();
  const location = useLocation();
  const { history, latestResult, setLatestResult } = useTruthLens();

  const [result, setResult] = useState(() => {
    if (location.state?.result) return location.state.result;
    if (id) {
      const fromHistory = history.find((item) => item.analysis_id === id);
      if (fromHistory) return fromHistory;
      if (latestResult?.analysis_id === id) return latestResult;
      return null;
    }
    return latestResult || history[0] || null;
  });
  const [loading, setLoading] = useState(!result && Boolean(id));
  const [loadError, setLoadError] = useState('');
  const [copied, setCopied] = useState(false);
  const [openAccordions, setOpenAccordions] = useState({ 0: true });

  useEffect(() => {
    if (location.state?.result) {
      setResult(location.state.result);
      setLatestResult(location.state.result);
      setLoading(false);
      setLoadError('');
      setOpenAccordions({ 0: true });
      return undefined;
    }

    if (!id) {
      const fallback = latestResult || history[0] || null;
      setResult(fallback);
      setLoading(false);
      return undefined;
    }

    const cached = history.find((item) => item.analysis_id === id);
    if (cached) {
      setResult(cached);
      setLatestResult(cached);
      setLoading(false);
      setLoadError('');
      return undefined;
    }

    const controller = new AbortController();
    setLoading(true);
    setLoadError('');

    getHistoryItem(id, controller.signal)
      .then((data) => {
        setResult(data);
        setLatestResult(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setLoadError(err.message || 'Analysis could not be found in session history.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [id, location.state, history, latestResult, setLatestResult]);

  async function handleCopySummary() {
    if (!result) return;
    const text = buildSummaryClipboardText(result);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored gracefully
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleExportJson() {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `truthlens-${result.analysis_id || 'report'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function toggleAccordion(idx) {
    setOpenAccordions((prev) => ({ ...prev, [idx]: !prev[idx] }));
  }

  if (loading) {
    return (
      <main className="flex-1 w-full max-w-6xl mx-auto px-gutter-md sm:px-gutter-lg pt-16 pb-20 flex flex-col items-center">
        <div className="rounded-lg bg-light-surface-bright border border-light-outline-variant p-8 flex items-center gap-3">
          <span
            className="material-symbols-outlined text-headline-md text-light-primary animate-spin"
            aria-hidden="true"
          >
            progress_activity
          </span>
          <span className="font-body text-body-md text-light-on-surface-variant">
            Loading verification report...
          </span>
        </div>
      </main>
    );
  }

  if (!result || loadError) {
    return (
      <main className="flex-1 w-full max-w-6xl mx-auto px-gutter-md sm:px-gutter-lg pt-16 pb-20 flex flex-col items-center">
        <section className="w-full max-w-xl rounded-lg bg-light-surface-bright border border-light-outline-variant p-10 flex flex-col items-center text-center gap-4 animate-surface-enter">
          <span
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface-container text-light-on-surface-variant"
            aria-hidden="true"
          >
            <span className="material-symbols-outlined text-headline-md">find_in_page</span>
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="font-title text-title-lg text-light-on-surface">
              Report Not Available
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {loadError || 'No active analysis selected. Submit a claim, headline, or URL to view results.'}
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-md bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
            <span className="font-label text-label-lg">Run New Analysis</span>
          </Link>
        </section>
      </main>
    );
  }

  const verdictStyle = getVerdictStyle(result.verdict);
  const inputMeta = formatInputType(result.input_type);
  const redFlags = Array.isArray(result.red_flags) ? result.red_flags : [];
  const credibleSignals = Array.isArray(result.credible_signals) ? result.credible_signals : [];
  const manipulationTactics = Array.isArray(result.manipulation_tactics)
    ? result.manipulation_tactics
    : [];
  const keyClaims = Array.isArray(result.key_claims) ? result.key_claims : [];
  const citedSources = Array.isArray(result.cited_sources) ? result.cited_sources : [];
  const corroboration = Array.isArray(result.corroboration_results)
    ? result.corroboration_results
    : [];
  const imageAnalysis = Array.isArray(result.image_analysis) ? result.image_analysis : [];
  const ml = result.ml_prediction;
  const signalCount = credibleSignals.length + corroboration.length;

  const showMetadataBanner = Boolean(
    result.article_metadata?.title || result.article_metadata?.domain || result.source_url
  );

  return (
    <main className="flex-1 w-full max-w-6xl mx-auto px-gutter-md sm:px-gutter-lg pt-8 pb-20 flex flex-col gap-gutter-lg animate-surface-enter">
      {/* Top Utility Bar */}
      <section aria-label="Result actions" className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-md bg-light-surface-bright text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
            <span className="font-label text-label-lg">New Analysis</span>
          </Link>

          <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-light-surface-bright border border-light-outline-variant text-light-on-surface-variant">
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              {inputMeta.icon}
            </span>
            <span className="font-label text-label-md">{inputMeta.label}</span>
          </span>

          <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-light-surface-container border border-light-outline-variant text-light-on-surface-variant">
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              timer
            </span>
            <span className="font-mono text-mono-sm tabular-nums">
              {formatProcessingTime(result.processing_time_ms)}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-md bg-light-surface-bright text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container active:scale-95 transition-transform duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <span
              className={`material-symbols-outlined text-title-md ${copied ? 'text-verdict-real' : ''}`}
              aria-hidden="true"
            >
              {copied ? 'check' : 'content_copy'}
            </span>
            <span className="font-label text-label-lg">{copied ? 'Copied' : 'Copy Summary'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            aria-label="Export analysis as JSON"
            title="Export JSON"
            className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-bright text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container active:scale-95 transition-transform duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              download
            </span>
          </button>
        </div>
      </section>

      {/* Conditional Article Metadata Banner */}
      {showMetadataBanner && (
        <section
          aria-label="Analyzed source metadata"
          className="rounded-lg bg-light-surface-bright border border-light-outline-variant px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex flex-col gap-0.5 min-w-0">
            <h1 className="font-title text-title-md text-light-on-surface truncate">
              {result.article_metadata?.title || result.source_url}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-light-on-surface-variant">
              {(result.article_metadata?.domain || result.domain_info?.domain) && (
                <span className="font-mono text-mono-sm">
                  {result.article_metadata?.domain || result.domain_info?.domain}
                </span>
              )}
              {result.article_metadata?.date && (
                <>
                  <span aria-hidden="true">•</span>
                  <span className="font-body text-body-sm">
                    Published {result.article_metadata.date}
                  </span>
                </>
              )}
            </div>
          </div>
          {result.source_url && (
            <a
              href={result.source_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open original source article"
              className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-md bg-light-surface-bright text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                open_in_new
              </span>
            </a>
          )}
        </section>
      )}

      {/* Hero Verdict Card */}
      <section
        aria-label="Credibility verdict"
        className="rounded-lg bg-light-surface-bright border border-light-outline-variant p-6 flex flex-col md:flex-row items-center md:items-stretch gap-6"
      >
        {/* Left: Circular Credibility Gauge */}
        <div className="w-full md:w-60 shrink-0 flex flex-col items-center justify-center gap-3 pb-4 md:pb-0 md:pr-6 border-b md:border-b-0 md:border-r border-light-outline-variant">
          <CredibilityGauge
            score={result.credibility_score}
            strokeClass={verdictStyle.gaugeStroke}
          />

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full ${verdictStyle.softBadge}`}
          >
            <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
              {verdictStyle.confidenceIcon}
            </span>
            <span className="font-label text-label-md">
              {result.confidence || 'Medium'} Confidence
            </span>
          </span>
        </div>

        {/* Right: Verdict Summary & Recommended Action */}
        <div className="flex-1 flex flex-col justify-between gap-4 text-center md:text-left">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full ${verdictStyle.solidBadge}`}
              >
                <span className="font-label text-label-md">{verdictStyle.displayLabel}</span>
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                {signalCount > 0
                  ? `${signalCount} signals evaluated`
                  : `${redFlags.length} flags identified`}
              </span>
            </div>

            <h2 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-light-on-surface">
              {verdictStyle.headline}
            </h2>

            {result.summary && (
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                {result.summary}
              </p>
            )}
          </div>

          {result.advice && (
            <div
              className={`rounded border px-4 py-3 flex items-start gap-2.5 text-left ${verdictStyle.adviceBox}`}
            >
              <span
                className="material-symbols-outlined text-title-md shrink-0 mt-0.5"
                aria-hidden="true"
              >
                {verdictStyle.adviceIcon}
              </span>
              <p className="font-body text-body-sm text-balance">
                <strong>Recommended Action:</strong> {result.advice}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Primary 2-Column Forensic Bento Grid */}
      <section
        aria-label="Detailed forensic breakdown"
        className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-start"
      >
        {/* Left Column */}
        <div className="flex flex-col gap-gutter-lg">
          {/* Red Flags Card */}
          <article className="rounded-lg bg-light-surface-bright border border-light-outline-variant p-6 flex flex-col gap-3">
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="material-symbols-outlined text-title-md text-verdict-fake"
                  aria-hidden="true"
                >
                  flag
                </span>
                <h3 className="font-title text-title-lg text-light-on-surface">Red Flags</h3>
              </div>
              <span
                className={`font-mono text-mono-sm ${
                  redFlags.length > 0 ? 'text-verdict-fake' : 'text-light-on-surface-variant'
                }`}
              >
                {redFlags.length} detected
              </span>
            </header>

            {redFlags.length > 0 ? (
              <ul className="flex flex-col gap-2.5">
                {redFlags.map((flag, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span
                      className="w-2 h-2 rounded-full bg-verdict-fake shrink-0 mt-2"
                      aria-hidden="true"
                    />
                    <span className="font-body text-body-md text-light-on-surface-variant">
                      {flag}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded bg-light-surface-container px-4 py-3 flex items-center gap-2.5">
                <span
                  className="material-symbols-outlined text-title-md text-verdict-real"
                  aria-hidden="true"
                >
                  check_circle
                </span>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  No major red flags detected in headline, body prose, or source attribution.
                </p>
              </div>
            )}
          </article>

          {/* Credible Signals Card */}
          <article className="rounded-lg bg-light-surface-bright border border-light-outline-variant p-6 flex flex-col gap-3">
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="material-symbols-outlined text-title-md text-verdict-real"
                  aria-hidden="true"
                >
                  verified_user
                </span>
                <h3 className="font-title text-title-lg text-light-on-surface">Credible Signals</h3>
              </div>
              <span className="font-mono text-mono-sm text-verdict-real">
                {credibleSignals.length} verified
              </span>
            </header>

            {credibleSignals.length > 0 ? (
              <ul className="flex flex-col gap-2.5">
                {credibleSignals.map((sig, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span
                      className="w-2 h-2 rounded-full bg-verdict-real shrink-0 mt-2"
                      aria-hidden="true"
                    />
                    <span className="font-body text-body-md text-light-on-surface-variant">
                      {sig}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded bg-light-surface-container px-4 py-3 flex items-center gap-2.5">
                <span
                  className="material-symbols-outlined text-title-md text-light-outline"
                  aria-hidden="true"
                >
                  info
                </span>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  No strong independent credibility signals were identified in this text.
                </p>
              </div>
            )}
          </article>

          {/* Manipulation Tactics Card */}
          <article className="rounded-lg bg-light-surface-bright border border-light-outline-variant p-6 flex flex-col gap-3">
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="material-symbols-outlined text-title-md text-light-secondary"
                  aria-hidden="true"
                >
                  psychology_alt
                </span>
                <h3 className="font-title text-title-lg text-light-on-surface">
                  Manipulation Tactics
                </h3>
              </div>
              <span
                className={`font-mono text-mono-sm ${
                  manipulationTactics.length > 0
                    ? 'text-verdict-misleading'
                    : 'text-light-on-surface-variant'
                }`}
              >
                {manipulationTactics.length > 0
                  ? `${manipulationTactics.length} flagged`
                  : 'Low risk'}
              </span>
            </header>

            <div className="flex flex-wrap gap-2">
              {manipulationTactics.length > 0 ? (
                manipulationTactics.map((tactic, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-verdict-misleading-container text-on-verdict-misleading-container"
                  >
                    <span className="font-label text-label-md">{tactic}</span>
                  </span>
                ))
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container text-light-on-surface-variant">
                    <span className="font-label text-label-md">Neutral Tone</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container text-light-on-surface-variant">
                    <span className="font-label text-label-md">No False Urgency</span>
                  </span>
                </>
              )}
            </div>
          </article>

          {/* Detailed AI Reasoning Card */}
          {result.reasoning && (
            <article className="rounded-lg bg-light-surface-bright border border-light-outline-variant p-6 flex flex-col gap-3">
              <header className="flex items-center gap-2">
                <span
                  className="material-symbols-outlined text-title-md text-light-primary"
                  aria-hidden="true"
                >
                  article
                </span>
                <h3 className="font-title text-title-lg text-light-on-surface">
                  Detailed AI Reasoning
                </h3>
              </header>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty whitespace-pre-line">
                {result.reasoning}
              </p>
            </article>
          )}
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-gutter-lg">
          {/* ML Classifier Breakdown Card */}
          {ml && (
            <article className="rounded-lg bg-light-surface-bright border border-light-outline-variant p-6 flex flex-col gap-4">
              <header className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="material-symbols-outlined text-title-md text-light-primary"
                    aria-hidden="true"
                  >
                    analytics
                  </span>
                  <h3 className="font-title text-title-lg text-light-on-surface">
                    ML Classifier Breakdown
                  </h3>
                </div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {(ml.model_accuracy * 100).toFixed(1)}% acc •{' '}
                  {ml.training_samples >= 1000
                    ? `${Math.round(ml.training_samples / 1000)}k`
                    : ml.training_samples}{' '}
                  samples
                </span>
              </header>

              {/* Dual Probability Bars */}
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-verdict-real">
                      Real Probability
                    </span>
                    <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                      {(ml.real_probability * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-light-surface-container overflow-hidden">
                    <div
                      className="h-full rounded-full bg-verdict-real transition-all duration-gauge-sweep ease-gauge-sweep"
                      style={{ width: `${Math.min(100, Math.max(0, ml.real_probability * 100))}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-verdict-fake">
                      Fake Probability
                    </span>
                    <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                      {(ml.fake_probability * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-light-surface-container overflow-hidden">
                    <div
                      className="h-full rounded-full bg-verdict-fake transition-all duration-gauge-sweep ease-gauge-sweep"
                      style={{ width: `${Math.min(100, Math.max(0, ml.fake_probability * 100))}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Weighted Keyword Chips */}
              {Array.isArray(ml.top_signals) && ml.top_signals.length > 0 && (
                <div className="pt-2 border-t border-light-outline-variant flex flex-col gap-2">
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    Top Weighted Signals
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {ml.top_signals.map((sig, i) => {
                      const isReal = String(sig.direction || '').toLowerCase() === 'real';
                      return (
                        <span
                          key={`${sig.term}-${i}`}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${
                            isReal
                              ? 'bg-verdict-real-container text-on-verdict-real-container'
                              : 'bg-verdict-fake-container text-on-verdict-fake-container'
                          }`}
                        >
                          <span className="font-mono text-mono-sm">
                            {isReal ? '+' : '-'}
                            {sig.term}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </article>
          )}

          {/* Domain & Cited Sources Card */}
          {(result.domain_info || citedSources.length > 0) && (
            <article className="rounded-lg bg-light-surface-bright border border-light-outline-variant p-6 flex flex-col gap-4">
              <header className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="material-symbols-outlined text-title-md text-light-tertiary"
                    aria-hidden="true"
                  >
                    domain_verification
                  </span>
                  <h3 className="font-title text-title-lg text-light-on-surface">
                    Domain &amp; Cited Sources
                  </h3>
                </div>
                {result.domain_info?.rating && (
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full ${getDomainRatingBadge(
                      result.domain_info.rating
                    )}`}
                  >
                    <span className="font-label text-label-md">{result.domain_info.rating}</span>
                  </span>
                )}
              </header>

              {result.domain_info && (
                <div className="grid grid-cols-2 gap-3 rounded bg-light-surface-container p-3.5">
                  <div className="flex flex-col min-w-0">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Domain
                    </span>
                    <span className="font-mono text-mono-md text-light-on-surface truncate">
                      {result.domain_info.domain}
                    </span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Editorial Bias
                    </span>
                    <span className="font-body text-body-md text-light-on-surface truncate">
                      {result.domain_info.bias || 'Unknown'}
                    </span>
                  </div>
                </div>
              )}

              {citedSources.length > 0 && (
                <ul className="flex flex-col gap-2">
                  {citedSources.map((src, i) => (
                    <li key={`${src.domain}-${i}`} className="flex items-center justify-between gap-2">
                      <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                        {src.rating} {src.bias ? `• ${src.bias}` : ''}
                      </span>
                      <span className="font-mono text-mono-sm text-light-primary shrink-0">
                        {src.domain}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          )}

          {/* Web Corroboration Accordion */}
          <article className="rounded-lg bg-light-surface-bright border border-light-outline-variant p-6 flex flex-col gap-3">
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="material-symbols-outlined text-title-md text-light-primary"
                  aria-hidden="true"
                >
                  public
                </span>
                <h3 className="font-title text-title-lg text-light-on-surface">
                  Web Corroboration
                </h3>
              </div>
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                {corroboration.length > 0
                  ? `${corroboration.length} ${corroboration.length === 1 ? 'claim' : 'claims'} checked`
                  : `${keyClaims.length} ${keyClaims.length === 1 ? 'claim' : 'claims'} extracted`}
              </span>
            </header>

            {corroboration.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {corroboration.map((entry, idx) => {
                  const expanded = Boolean(openAccordions[idx]);
                  const matches = Array.isArray(entry.results) ? entry.results : [];
                  return (
                    <div
                      key={idx}
                      className="rounded border border-light-outline-variant bg-light-surface-container-low overflow-hidden"
                    >
                      <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => toggleAccordion(idx)}
                        className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                      >
                        <span className="font-label text-label-lg text-light-on-surface">
                          {entry.claim}
                        </span>
                        <span
                          className={`material-symbols-outlined text-title-md text-light-on-surface-variant shrink-0 transition-transform duration-state-change ${
                            expanded ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        >
                          expand_more
                        </span>
                      </button>

                      {expanded && (
                        <div className="px-4 pb-3 pt-2 border-t border-light-outline-variant/60 flex flex-col gap-2.5">
                          {matches.length > 0 ? (
                            matches.map((m, mIdx) => (
                              <div key={mIdx} className="flex flex-col gap-1">
                                <a
                                  href={m.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-label text-label-md text-light-primary hover:underline inline-flex items-center gap-1"
                                >
                                  <span>{m.title || m.url}</span>
                                  <span
                                    className="material-symbols-outlined text-body-sm"
                                    aria-hidden="true"
                                  >
                                    open_in_new
                                  </span>
                                </a>
                                {m.snippet && (
                                  <p className="font-body text-body-sm text-light-on-surface-variant">
                                    {m.snippet}
                                  </p>
                                )}
                              </div>
                            ))
                          ) : (
                            <p className="font-body text-body-sm text-light-on-surface-variant">
                              No direct corroborating articles returned for this claim.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : keyClaims.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {keyClaims.map((claim, idx) => (
                  <li
                    key={idx}
                    className="rounded border border-light-outline-variant bg-light-surface-container-low px-4 py-2.5 font-body text-body-sm text-light-on-surface"
                  >
                    {claim}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded bg-light-surface-container px-4 py-3">
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  No external web corroboration matches returned for this submission.
                </p>
              </div>
            )}
          </article>

          {/* Conditional Image Forensics Card */}
          {imageAnalysis.length > 0 && (
            <article className="rounded-lg bg-light-surface-bright border border-light-outline-variant p-6 flex flex-col gap-3">
              <header className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="material-symbols-outlined text-title-md text-light-secondary"
                    aria-hidden="true"
                  >
                    image_search
                  </span>
                  <h3 className="font-title text-title-lg text-light-on-surface">Image Forensics</h3>
                </div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {imageAnalysis.length} inspected
                </span>
              </header>
              <ul className="flex flex-col gap-2.5">
                {imageAnalysis.map((img, i) => (
                  <li
                    key={i}
                    className="rounded bg-light-surface-container p-3 font-body text-body-sm text-light-on-surface-variant"
                  >
                    {typeof img === 'string'
                      ? img
                      : img?.summary || img?.verdict || JSON.stringify(img)}
                  </li>
                ))}
              </ul>
            </article>
          )}
        </div>
      </section>
    </main>
  );
}
