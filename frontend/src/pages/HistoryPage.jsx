import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTruthLens } from '../context/truthLensStore';
import {
  formatInputType,
  formatRelativeTime,
  getAnalysisTitle,
  getVerdictStyle,
  normalizeVerdictKey,
} from '../utils/verdicts';

const FILTER_OPTIONS = [
  { key: 'all', label: 'All' },
  { key: 'real', label: 'Likely Real' },
  { key: 'fake', label: 'Likely Fake' },
  { key: 'misleading', label: 'Misleading' },
  { key: 'mixed', label: 'Mixed' },
];

export default function HistoryPage() {
  const { history, historyLoading, refreshHistory, removeHistoryItem, clearAllHistory } =
    useTruthLens();
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [clearingAll, setClearingAll] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  useEffect(() => {
    if (!confirmClear) return undefined;
    const timer = setTimeout(() => setConfirmClear(false), 4500);
    return () => clearTimeout(timer);
  }, [confirmClear]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return history.filter((item) => {
      const vKey = normalizeVerdictKey(item.verdict);
      const matchesVerdict = activeFilter === 'all' || vKey === activeFilter;
      if (!matchesVerdict) return false;
      if (!q) return true;
      const searchable = [
        getAnalysisTitle(item),
        item.summary,
        item.verdict,
        item.domain_info?.domain,
        item.article_metadata?.domain,
        item.source_url,
        ...(item.key_claims || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return searchable.includes(q);
    });
  }, [history, activeFilter, searchQuery]);

  async function handleDeleteOne(analysisId) {
    setActionError('');
    setBusyId(analysisId);
    try {
      await removeHistoryItem(analysisId);
    } catch (err) {
      setActionError(err.message || 'Could not delete item.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleClearAll() {
    if (history.length === 0 || clearingAll) return;
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setActionError('');
    setClearingAll(true);
    try {
      await clearAllHistory();
      setConfirmClear(false);
    } catch (err) {
      setActionError(err.message || 'Could not clear history.');
    } finally {
      setClearingAll(false);
    }
  }

  return (
    <main
      id="history"
      className="flex-1 w-full max-w-6xl mx-auto px-gutter-md sm:px-gutter-lg pt-10 pb-20 flex flex-col gap-gutter-lg animate-surface-enter"
    >
      {/* Page Header Row */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-light-on-surface">
            Analysis History
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Recent session verifications stored in backend memory.
          </p>
        </div>

        <button
          type="button"
          disabled={history.length === 0 || clearingAll}
          onClick={handleClearAll}
          className="self-start sm:self-auto inline-flex items-center justify-center gap-2 h-10 px-4 rounded-md bg-light-surface-bright text-verdict-fake border border-verdict-fake/35 hover:bg-verdict-fake-container transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-light-surface-bright"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            delete_sweep
          </span>
          <span className="font-label text-label-lg">
            {clearingAll ? 'Clearing...' : confirmClear ? 'Confirm Clear?' : 'Clear All'}
          </span>
        </button>
      </section>

      {actionError && (
        <div
          role="alert"
          className="rounded bg-verdict-fake-container border border-verdict-fake/30 px-4 py-3 text-on-verdict-fake-container font-body text-body-sm"
        >
          {actionError}
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <section
        aria-label="Filter and search history"
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md"
      >
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-lg bg-light-surface-container border border-light-outline-variant">
          {FILTER_OPTIONS.map((opt) => {
            const isActive = activeFilter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setActiveFilter(opt.key)}
                className={`h-8 px-3 rounded-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                  isActive
                    ? 'bg-light-surface-bright text-light-on-surface border border-light-outline-variant'
                    : 'text-light-on-surface-variant hover:text-light-on-surface border border-transparent'
                }`}
              >
                <span className="font-label text-label-md">{opt.label}</span>
              </button>
            );
          })}
        </div>

        <label className="relative flex items-center w-full lg:w-80">
          <span className="sr-only">Search history</span>
          <span
            aria-hidden="true"
            className="material-symbols-outlined text-title-md text-light-outline absolute left-3 pointer-events-none"
          >
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by domain, claim, or summary..."
            className="w-full h-10 pl-10 pr-3.5 rounded-md bg-light-surface-bright text-light-on-surface placeholder:text-light-outline border border-light-outline-variant focus:outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary"
          />
        </label>
      </section>

      {/* History List or Empty State */}
      {historyLoading ? (
        <section className="rounded-lg bg-light-surface-bright border border-light-outline-variant p-10 flex items-center justify-center gap-3">
          <span
            className="material-symbols-outlined text-title-lg text-light-primary animate-spin"
            aria-hidden="true"
          >
            progress_activity
          </span>
          <span className="font-body text-body-md text-light-on-surface-variant">
            Loading session history...
          </span>
        </section>
      ) : filteredItems.length > 0 ? (
        <section aria-label="Verification history items" className="flex flex-col gap-3">
          {filteredItems.map((item) => {
            const vStyle = getVerdictStyle(item.verdict);
            const inputMeta = formatInputType(item.input_type);
            const domain = item.article_metadata?.domain || item.domain_info?.domain;
            const metaLine = [inputMeta.label, domain, formatRelativeTime(item.timestamp)]
              .filter(Boolean)
              .join(' • ');

            return (
              <article
                key={item.analysis_id}
                className="rounded-lg bg-light-surface-bright border border-light-outline-variant p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors duration-state-change hover:border-light-outline"
              >
                <div className="flex flex-col gap-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full ${vStyle.softBadge}`}
                    >
                      <span className="font-label text-label-md">{vStyle.displayLabel}</span>
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                      {item.credibility_score}/100
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant">
                      {metaLine}
                    </span>
                  </div>

                  <h2 className="font-title text-title-md text-light-on-surface truncate">
                    {getAnalysisTitle(item)}
                  </h2>

                  {item.summary && (
                    <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                      {item.summary}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to={`/results/${encodeURIComponent(item.analysis_id)}`}
                    state={{ result: item }}
                    className="inline-flex items-center justify-center h-10 px-4 rounded-md bg-light-surface-bright text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                  >
                    <span className="font-label text-label-lg">Open</span>
                  </Link>

                  <button
                    type="button"
                    disabled={busyId === item.analysis_id}
                    aria-label="Delete this analysis"
                    onClick={() => handleDeleteOne(item.analysis_id)}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-bright text-light-on-surface border border-light-outline-variant hover:bg-verdict-fake-container hover:text-verdict-fake focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary disabled:opacity-45"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <section className="rounded-lg bg-light-surface-bright border border-light-outline-variant p-12 flex flex-col items-center text-center gap-4">
          <span
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface-container text-light-on-surface-variant"
            aria-hidden="true"
          >
            <span className="material-symbols-outlined text-headline-md">history</span>
          </span>
          <div className="flex flex-col gap-1">
            <h2 className="font-title text-title-lg text-light-on-surface">No analyses found</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {history.length > 0
                ? 'No stored analyses match your current filter or search query.'
                : 'Run a new verification to populate your session history.'}
            </p>
          </div>
          {history.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setActiveFilter('all');
                setSearchQuery('');
              }}
              className="inline-flex items-center justify-center h-11 px-6 rounded-md bg-light-surface-bright text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span className="font-label text-label-lg">Reset Filters</span>
            </button>
          ) : (
            <Link
              to="/"
              className="inline-flex items-center justify-center h-11 px-6 rounded-md bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span className="font-label text-label-lg">Analyze Your First Claim</span>
            </Link>
          )}
        </section>
      )}
    </main>
  );
}
