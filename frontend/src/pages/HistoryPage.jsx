import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import { useAnalysis } from '../context/analysisContextStore';
import {
  formatShortInputType,
  formatTimestamp,
  getVerdictMeta,
  HISTORY_FILTER_OPTIONS,
} from '../utils/verdicts';

export default function HistoryPage() {
  const navigate = useNavigate();
  const {
    history,
    historyLoading,
    fetchHistory,
    removeHistoryItem,
    clearAllHistory,
    setCurrentResult,
  } = useAnalysis();

  const [activeFilter, setActiveFilter] = useState('all');

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const filteredItems = history.filter((item) => {
    if (activeFilter === 'all') return true;
    return getVerdictMeta(item.verdict).key === activeFilter;
  });

  function handleOpenReport(item) {
    setCurrentResult(item);
    navigate(`/results/${encodeURIComponent(item.analysis_id)}`);
  }

  return (
    <Layout onBrandClick={() => setCurrentResult(null)}>
      <div className="max-w-6xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface uppercase">
              ANALYSIS HISTORY
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Last 20 cached verification reports from your current server session.
            </p>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={fetchHistory}
              disabled={historyLoading}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant font-body text-label-lg hover:bg-surface-container-low disabled:opacity-60"
            >
              <span
                className={`material-symbols-outlined text-body-md ${
                  historyLoading ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              >
                refresh
              </span>
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={clearAllHistory}
              disabled={history.length === 0}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-md bg-surface-container-lowest text-verdict-fake-text border border-outline-variant font-body text-label-lg hover:bg-surface-container-low disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                delete
              </span>
              <span>Clear History</span>
            </button>
          </div>
        </div>

        {/* Verdict Filter Bar */}
        <div
          className="flex flex-wrap items-center gap-gutter-sm"
          role="toolbar"
          aria-label="Filter history by verdict"
        >
          {HISTORY_FILTER_OPTIONS.map((filter) => {
            const isSelected = activeFilter === filter.key;
            return (
              <button
                key={filter.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setActiveFilter(filter.key)}
                className={
                  isSelected
                    ? 'px-3.5 py-1.5 rounded-full bg-primary text-on-primary font-label text-label-md'
                    : 'px-3.5 py-1.5 rounded-full bg-surface-container-lowest text-on-surface-variant border border-outline-variant font-label text-label-md hover:text-on-surface'
                }
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        {/* History Cards List or Empty State */}
        {filteredItems.length > 0 ? (
          <section className="flex flex-col gap-gutter-md">
            {filteredItems.map((item, idx) => {
              const verdictMeta = getVerdictMeta(item.verdict);
              return (
                <article
                  key={item.analysis_id}
                  style={{ animationDelay: `${Math.min(idx * 45, 320)}ms` }}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md animate-fade-up transition-all duration-state-change hover:-translate-y-0.5 hover:border-outline"
                >
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-sm">
                      <span
                        className={`px-2.5 py-1 rounded-full font-label text-label-md uppercase ${verdictMeta.badgeClass}`}
                      >
                        {verdictMeta.label}
                      </span>
                      <span className="font-label text-label-md text-on-surface tabular-nums">
                        Score: {item.credibility_score ?? 0} / 100
                      </span>
                    </div>
                    <div className="flex items-center gap-gutter-md">
                      <span className="font-label text-label-md text-on-surface-variant">
                        {formatShortInputType(item.input_type)}
                      </span>
                      <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                        {formatTimestamp(item.timestamp)}
                      </span>
                    </div>
                  </div>
                  <p className="font-body text-body-md text-on-surface-variant max-w-prose">
                    {item.article_metadata?.title
                      ? `${item.article_metadata.title} — ${item.summary}`
                      : item.summary}
                  </p>
                  <div className="flex items-center justify-between pt-gutter-sm border-t border-outline-variant">
                    <button
                      type="button"
                      onClick={() => removeHistoryItem(item.analysis_id)}
                      aria-label="Delete report from history"
                      className="inline-flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant hover:text-verdict-fake-text transition-colors duration-state-change"
                    >
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        delete_outline
                      </span>
                      <span>Remove</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenReport(item)}
                      className="inline-flex items-center gap-gutter-xs font-body text-label-lg text-on-surface hover:opacity-75"
                    >
                      <span>View Full Report</span>
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        ) : (
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
            <span
              className="material-symbols-outlined text-headline-lg text-on-surface-variant"
              aria-hidden="true"
            >
              history
            </span>
            <h2 className="font-headline text-headline-sm text-on-surface">
              {history.length === 0 ? 'No cached analyses' : 'No matching reports'}
            </h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-prose">
              {history.length === 0
                ? 'Your session history is empty. Run a new check on any headline, claim, or article URL.'
                : 'No cached reports match the selected verdict filter. Try another filter or run a new analysis.'}
            </p>
            <Link
              to="/"
              onClick={() => setCurrentResult(null)}
              className="inline-flex items-center gap-gutter-sm pl-2 pr-gutter-lg py-2 rounded-md bg-primary text-on-primary font-body text-label-lg hover:opacity-90"
            >
              <span
                className="inline-flex items-center justify-center w-7 h-7 rounded-sm bg-accent text-on-primary"
                aria-hidden="true"
              >
                <span className="material-symbols-outlined text-body-md">arrow_forward</span>
              </span>
              <span>Analyze Something Now</span>
            </Link>
          </section>
        )}
      </div>
    </Layout>
  );
}
