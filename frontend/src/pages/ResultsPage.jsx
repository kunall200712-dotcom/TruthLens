import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import ResultsDashboard from '../components/results/ResultsDashboard';
import { useAnalysis } from '../context/analysisContextStore';
import { SAMPLE_REPORT } from '../utils/verdicts';

export default function ResultsPage() {
  const navigate = useNavigate();
  const { analysisId } = useParams();
  const { currentResult, setCurrentResult, loadHistoryItemById } = useAnalysis();
  const [loadingReport, setLoadingReport] = useState(Boolean(analysisId));
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    if (!analysisId) {
      setLoadingReport(false);
      setNotFound(false);
      return;
    }

    if (currentResult?.analysis_id === analysisId) {
      setLoadingReport(false);
      setNotFound(false);
      return;
    }

    setLoadingReport(true);
    setNotFound(false);
    loadHistoryItemById(analysisId).then((item) => {
      if (!active) return;
      setLoadingReport(false);
      if (!item) {
        setNotFound(true);
      }
    });

    return () => {
      active = false;
    };
  }, [analysisId, currentResult?.analysis_id, loadHistoryItemById]);

  const activeResult = analysisId ? currentResult : currentResult || SAMPLE_REPORT;

  function handleAnalyzeAnother() {
    setCurrentResult(null);
    navigate('/');
  }

  return (
    <Layout onBrandClick={() => setCurrentResult(null)}>
      {loadingReport ? (
        <div className="max-w-4xl mx-auto px-gutter-lg py-section">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
            <span
              className="material-symbols-outlined text-headline-lg text-accent animate-spin"
              aria-hidden="true"
            >
              progress_activity
            </span>
            <p className="font-body text-body-md text-on-surface-variant">
              Loading report from backend history...
            </p>
          </div>
        </div>
      ) : notFound ? (
        <div className="max-w-4xl mx-auto px-gutter-lg py-section">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
            <span
              className="material-symbols-outlined text-headline-lg text-on-surface-variant"
              aria-hidden="true"
            >
              search_off
            </span>
            <h1 className="font-headline text-headline-sm text-on-surface">
              Report not found in server cache
            </h1>
            <p className="font-body text-body-md text-on-surface-variant max-w-prose">
              Cached analyses reset when the backend server restarts or after 20 newer analyses.
            </p>
            <div className="flex items-center gap-gutter-sm">
              <Link
                to="/"
                onClick={() => setCurrentResult(null)}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-md bg-primary text-on-primary font-body text-label-lg"
              >
                Analyze New Content
              </Link>
              <Link
                to="/history"
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant font-body text-label-lg"
              >
                View History
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <ResultsDashboard result={activeResult} onAnalyzeAnother={handleAnalyzeAnother} />
      )}
    </Layout>
  );
}
