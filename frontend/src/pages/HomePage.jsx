import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import ResultsDashboard from '../components/results/ResultsDashboard';
import { useAnalysis } from '../context/analysisContextStore';
import { analyzeContent } from '../services/api';
import {
  detectInputTypeLabel,
  EXAMPLE_INPUTS,
  isHttpUrl,
  SAMPLE_REPORT,
} from '../utils/verdicts';

export default function HomePage() {
  const navigate = useNavigate();
  const {
    currentResult,
    setCurrentResult,
    lastInput,
    setLastInput,
    history,
    addResultToHistory,
    health,
    refreshHealth,
  } = useAnalysis();

  const [inputText, setInputText] = useState(lastInput || '');
  const [viewState, setViewState] = useState(() => (currentResult ? 'results' : 'input'));
  const [validationError, setValidationError] = useState('');
  const [apiError, setApiError] = useState('');
  const [loadingStep, setLoadingStep] = useState(1);
  const [loadingMessage, setLoadingMessage] = useState('Analyzing content...');
  const [timedOut, setTimedOut] = useState(false);

  const abortRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (currentResult) {
      setViewState('results');
    }
  }, [currentResult]);

  useEffect(() => {
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, []);

  function resetToInput() {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    setCurrentResult(null);
    setApiError('');
    setTimedOut(false);
    setViewState('input');
  }

  function handleTextChange(value) {
    setInputText(value);
    setLastInput(value);
    if (value.trim().length >= 10) {
      setValidationError('');
    }
  }

  function handleClear() {
    setInputText('');
    setLastInput('');
    setValidationError('');
    setApiError('');
    textareaRef.current?.focus();
  }

  function handleSelectExample(sampleText) {
    setInputText(sampleText);
    setLastInput(sampleText);
    setValidationError('');
    setApiError('');
  }

  async function runAnalysis(overrideText) {
    const textToAnalyze = (overrideText ?? inputText).trim();
    if (textToAnalyze.length < 10) {
      setValidationError('Enter at least 10 characters or a valid URL to analyze.');
      return;
    }

    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    const urlMode = isHttpUrl(textToAnalyze);
    setValidationError('');
    setApiError('');
    setTimedOut(false);
    setLoadingStep(1);
    setLoadingMessage(urlMode ? 'Fetching article...' : 'Analyzing content...');
    setViewState('loading');

    const step2Timer = setTimeout(() => {
      setLoadingStep(2);
      setLoadingMessage('Analyzing content...');
    }, 2500);

    const stillAnalyzingTimer = setTimeout(() => {
      setLoadingStep(3);
      setLoadingMessage('Running AI reasoning & live web corroboration...');
    }, 6000);

    const coldStartTimer = setTimeout(() => {
      setLoadingMessage('Waking up Render server — first request can take 30–40s...');
    }, 15000);

    const timeoutWarningTimer = setTimeout(() => {
      setTimedOut(true);
    }, 45000);

    try {
      const result = await analyzeContent(textToAnalyze, {
        signal: controller.signal,
        maxRetries: 2,
        onRetry: ({ attempt, maxAttempts }) => {
          setLoadingMessage(
            `Waking server & retrying automatically (attempt ${attempt} of ${maxAttempts})...`
          );
        },
      });
      addResultToHistory(result, textToAnalyze);
      setViewState('results');
    } catch (err) {
      if (err?.name === 'AbortError') {
        return;
      }
      setApiError(err?.message || 'Analysis failed. Please try again.');
    } finally {
      clearTimeout(step2Timer);
      clearTimeout(stillAnalyzingTimer);
      clearTimeout(coldStartTimer);
      clearTimeout(timeoutWarningTimer);
      abortRef.current = null;
    }
  }

  function handleCancelLoading() {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    setApiError('');
    setTimedOut(false);
    setViewState('input');
  }

  function handleInspectSampleReport() {
    setCurrentResult(SAMPLE_REPORT);
    navigate('/results');
  }

  const detectedType = detectInputTypeLabel(inputText);

  return (
    <Layout onBrandClick={resetToInput}>
      {viewState === 'results' && currentResult ? (
        <ResultsDashboard result={currentResult} onAnalyzeAnother={resetToInput} />
      ) : (
        <>
          {/* Hero & Diagrammatic Verification Flow Visual */}
          <section className="max-w-6xl mx-auto px-gutter-lg pt-section pb-gutter-xl">
            <div className="flex flex-col items-center text-center gap-gutter-lg">
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface tracking-wider uppercase text-balance animate-fade-up">
                VERIFY. ANALYZE.
              </h1>

              {/* Diagrammatic Verification Flow Visual */}
              <div
                className="w-full max-w-3xl py-gutter-md animate-fade-up"
                style={{ animationDelay: '70ms' }}
              >
                <div className="grid grid-cols-3 items-center gap-gutter-sm md:gap-gutter-lg">
                  {/* Left Inputs */}
                  <div className="flex flex-col items-end gap-gutter-lg">
                    <div className="flex items-center gap-gutter-sm">
                      <span className="px-2.5 py-1 rounded-full bg-surface-container-lowest border border-outline-variant font-label text-label-md text-on-surface-variant transition-colors duration-state-change hover:border-outline hover:text-on-surface">
                        Article
                      </span>
                      <span className="hidden sm:block relative w-10 h-px bg-outline-variant overflow-hidden">
                        <span className="absolute inset-y-0 w-4 bg-accent animate-flow-pulse" />
                      </span>
                      <span className="hidden sm:block w-1.5 h-1.5 rounded-full bg-primary" />
                    </div>
                    <div className="flex items-center gap-gutter-sm">
                      <span className="px-2.5 py-1 rounded-full bg-surface-container-lowest border border-outline-variant font-label text-label-md text-on-surface-variant transition-colors duration-state-change hover:border-outline hover:text-on-surface">
                        Headline
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-surface-container-lowest border border-outline-variant font-label text-label-md text-on-surface-variant transition-colors duration-state-change hover:border-outline hover:text-on-surface">
                        URL
                      </span>
                      <span className="hidden sm:block relative w-6 h-px bg-outline-variant overflow-hidden">
                        <span
                          className="absolute inset-y-0 w-3 bg-accent animate-flow-pulse"
                          style={{ animationDelay: '0.6s' }}
                        />
                      </span>
                      <span className="hidden sm:block w-1.5 h-1.5 rounded-full bg-primary" />
                    </div>
                  </div>

                  {/* Center Emblem Tile */}
                  <div className="flex justify-center">
                    <div className="relative w-24 h-24 md:w-28 md:h-28 rounded-xl bg-surface-container-low border border-outline-variant flex items-center justify-center p-gutter-sm">
                      <span
                        className="absolute inset-0 rounded-xl border border-accent/40 animate-lens-ring pointer-events-none"
                        aria-hidden="true"
                      />
                      <div className="relative w-full h-full rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-center shadow-sm">
                        <svg
                          width="36"
                          height="36"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          className="text-on-surface"
                          aria-hidden="true"
                        >
                          <circle cx="11" cy="11" r="7" />
                          <path d="M20 20l-4-4" />
                          <circle cx="11" cy="11" r="2.2" fill="currentColor" stroke="none" />
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Right Outputs */}
                  <div className="flex flex-col items-start gap-gutter-lg">
                    <div className="flex items-center gap-gutter-sm">
                      <span className="hidden sm:block w-1.5 h-1.5 rounded-full bg-primary" />
                      <span className="hidden sm:block relative w-10 h-px bg-outline-variant overflow-hidden">
                        <span
                          className="absolute inset-y-0 w-4 bg-primary animate-flow-pulse"
                          style={{ animationDelay: '1.1s' }}
                        />
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-surface-container-lowest border border-outline-variant font-label text-label-md text-on-surface-variant transition-colors duration-state-change hover:border-outline hover:text-on-surface">
                        Extract
                      </span>
                    </div>
                    <div className="flex items-center gap-gutter-sm flex-wrap">
                      <span className="hidden sm:block w-1.5 h-1.5 rounded-full bg-primary" />
                      <span className="hidden sm:block relative w-6 h-px bg-outline-variant overflow-hidden">
                        <span
                          className="absolute inset-y-0 w-3 bg-primary animate-flow-pulse"
                          style={{ animationDelay: '1.5s' }}
                        />
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-surface-container-lowest border border-outline-variant font-label text-label-md text-on-surface-variant transition-colors duration-state-change hover:border-outline hover:text-on-surface">
                        AI
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-surface-container-lowest border border-outline-variant font-label text-label-md text-on-surface-variant transition-colors duration-state-change hover:border-outline hover:text-on-surface">
                        Search
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-surface-container-lowest border border-outline-variant font-label text-label-md text-on-surface-variant transition-colors duration-state-change hover:border-outline hover:text-on-surface">
                        Score
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <h2
                className="font-display text-display-lg-mobile md:text-display-lg text-on-surface tracking-wider uppercase text-balance animate-fade-up"
                style={{ animationDelay: '130ms' }}
              >
                SEE THROUGH THE NOISE.
              </h2>
              <p
                className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty animate-fade-up"
                style={{ animationDelay: '180ms' }}
              >
                TruthLens cross-checks news articles, viral claims, and URLs against live web
                corroboration and domain credibility signals.
              </p>
            </div>
          </section>

          {/* Primary Analyzer Workspace */}
          <section className="max-w-4xl mx-auto px-gutter-lg pb-section">
            {viewState === 'input' && (
              <div
                className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg animate-fade-up transition-shadow duration-surface-enter hover:shadow-sm"
                style={{ animationDelay: '220ms' }}
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <label
                    htmlFor="analyzer-textarea"
                    className="font-label text-label-md text-on-surface-variant uppercase"
                  >
                    Content Input
                  </label>
                  {inputText.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClear}
                      className="inline-flex items-center gap-gutter-xs px-2.5 py-1 rounded bg-surface-container-low text-on-surface-variant hover:text-on-surface font-label text-label-md transition-colors duration-state-change"
                    >
                      <span>Clear</span>
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        close
                      </span>
                    </button>
                  )}
                </div>

                <div className="flex flex-col gap-gutter-sm">
                  <textarea
                    ref={textareaRef}
                    id="analyzer-textarea"
                    rows={5}
                    value={inputText}
                    onFocus={() => {
                      if (health.status !== 'online') {
                        refreshHealth();
                      }
                    }}
                    onChange={(e) => handleTextChange(e.target.value)}
                    placeholder="Paste news article text, headline, or URL..."
                    className="w-full rounded-md bg-surface text-on-surface border border-outline-variant p-gutter-md font-body text-body-lg placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary resize-y"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm px-1">
                    <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                      {inputText.length.toLocaleString()} chars | Detected: {detectedType}
                      {inputText.length > 50000 ? ' (will truncate to 50,000)' : ''}
                    </span>
                    {validationError && (
                      <span role="alert" className="font-label text-label-md text-verdict-fake-text">
                        {validationError}
                      </span>
                    )}
                  </div>
                </div>

                {/* Try an Example Row */}
                <div className="flex flex-col gap-gutter-sm">
                  <span className="font-label text-label-md text-on-surface-variant uppercase">
                    Try an example:
                  </span>
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    {EXAMPLE_INPUTS.map((example) => (
                      <button
                        key={example.key}
                        type="button"
                        onClick={() => handleSelectExample(example.text)}
                        className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-full bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-label-md transition-all duration-state-change hover:bg-surface-container-low hover:border-outline active:scale-[0.98]"
                      >
                        <span>{example.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Primary CTA */}
                <div className="flex justify-center pt-gutter-sm">
                  <button
                    type="button"
                    onClick={() => runAnalysis()}
                    className="group inline-flex items-center gap-gutter-sm pl-2 pr-gutter-lg py-2.5 rounded-md bg-primary text-on-primary font-body text-label-lg transition-all duration-state-change hover:opacity-90 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span
                      className="inline-flex items-center justify-center w-7 h-7 rounded-sm bg-accent text-on-primary transition-transform duration-state-change group-hover:translate-x-0.5"
                      aria-hidden="true"
                    >
                      <span className="material-symbols-outlined text-body-md">arrow_forward</span>
                    </span>
                    <span>Analyze Content</span>
                  </button>
                </div>
              </div>
            )}

            {viewState === 'loading' && (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-xl flex flex-col items-center text-center gap-gutter-lg animate-fade-up">
                {!apiError ? (
                  <>
                    <div className="relative w-16 h-16 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-center">
                      <span
                        className="absolute inset-0 rounded-lg border border-accent/50 animate-lens-ring pointer-events-none"
                        aria-hidden="true"
                      />
                      <span
                        className="material-symbols-outlined text-headline-lg text-accent animate-spin"
                        aria-hidden="true"
                      >
                        progress_activity
                      </span>
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <h3 className="font-headline text-headline-sm text-on-surface">
                        {timedOut
                          ? 'Taking longer than expected...'
                          : loadingMessage}
                      </h3>
                      <p className="font-body text-body-md text-on-surface-variant">
                        {timedOut
                          ? 'The server may be cold-starting or stuck. You can keep waiting, retry, or edit your input.'
                          : 'Cross-referencing claims against live search and domain signals.'}
                      </p>
                    </div>

                    {/* 3-Step Tracker */}
                    <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
                      {[
                        { num: 1, label: '1. Extract' },
                        { num: 2, label: '2. AI' },
                        { num: 3, label: '3. Search' },
                      ].map((step, index) => {
                        const active = loadingStep >= step.num;
                        return (
                          <div key={step.num} className="inline-flex items-center gap-gutter-sm">
                            {index > 0 && (
                              <span
                                className="text-on-surface-variant font-label text-label-md"
                                aria-hidden="true"
                              >
                                -&gt;
                              </span>
                            )}
                            <span
                              className={
                                active
                                  ? 'px-3 py-1.5 rounded-full bg-primary text-on-primary font-label text-label-md transition-colors duration-state-change'
                                  : 'px-3 py-1.5 rounded-full bg-surface-container-low text-on-surface-variant border border-outline-variant font-label text-label-md transition-colors duration-state-change'
                              }
                            >
                              {step.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-gutter-sm">
                      {timedOut && (
                        <button
                          type="button"
                          onClick={() => runAnalysis()}
                          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded-md bg-primary text-on-primary font-body text-label-lg hover:opacity-90"
                        >
                          <span>Retry Analysis</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleCancelLoading}
                        className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant font-body text-label-lg hover:bg-surface-container-low"
                      >
                        <span>Cancel</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-16 h-16 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-center">
                      <span
                        className="material-symbols-outlined text-headline-lg text-verdict-fake-text"
                        aria-hidden="true"
                      >
                        error
                      </span>
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <h3 className="font-headline text-headline-sm text-on-surface">
                        Analysis Could Not Complete
                      </h3>
                      <p role="alert" className="font-body text-body-md text-verdict-fake-text max-w-prose">
                        {apiError}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
                      <button
                        type="button"
                        onClick={() => runAnalysis()}
                        className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded-md bg-primary text-on-primary font-body text-label-lg hover:opacity-90"
                      >
                        <span>Retry Analysis</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelLoading}
                        className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant font-body text-label-lg hover:bg-surface-container-low"
                      >
                        <span>Edit Input</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </section>

          {viewState === 'input' && (
            <>
              {/* Metrics & Action Strip (Bento Card Pattern) */}
              <section className="max-w-6xl mx-auto px-gutter-lg pb-section">
                <div className="bg-surface-container-lowest border border-outline-variant rounded-lg grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-outline-variant">
                  <div className="p-gutter-lg md:p-gutter-xl flex flex-col justify-between gap-gutter-lg">
                    <span className="font-label text-label-md text-on-surface-variant uppercase">
                      Verification Pipeline
                    </span>
                    <div className="flex flex-col gap-gutter-xs">
                      <span className="font-display text-display-md text-on-surface tabular-nums">
                        6-Stage
                      </span>
                      <span className="font-body text-body-md text-on-surface-variant">
                        Extraction, AI reasoning &amp; live web search
                      </span>
                    </div>
                  </div>

                  <div className="p-gutter-lg md:p-gutter-xl flex flex-col justify-between gap-gutter-lg">
                    <span className="font-label text-label-md text-on-surface-variant uppercase">
                      Recent Session Cache
                    </span>
                    <div className="flex flex-col gap-gutter-xs">
                      <span className="font-display text-display-md text-on-surface tabular-nums">
                        {history.length > 0 ? history.length : '20'}
                      </span>
                      <span className="font-body text-body-md text-on-surface-variant">
                        {history.length > 0
                          ? 'Cached verification reports ready to reopen'
                          : 'Up to 20 cached verification reports per session'}
                      </span>
                    </div>
                  </div>

                  <div className="p-gutter-lg md:p-gutter-xl flex flex-col justify-between gap-gutter-md">
                    <p className="font-body text-body-md text-on-surface-variant text-pretty">
                      Inspect any article URL, headline, or social claim. Our pipeline scores
                      credibility from 0 to 100 with transparent evidence.
                    </p>
                    <div>
                      <Link
                        to="/about"
                        className="inline-flex items-center gap-gutter-sm px-gutter-md py-2 rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant font-body text-label-lg hover:bg-surface-container-low transition-colors duration-state-change"
                      >
                        <span
                          className="w-5 h-5 rounded-sm bg-primary text-on-primary inline-flex items-center justify-center"
                          aria-hidden="true"
                        >
                          <span className="material-symbols-outlined text-label-md">layers</span>
                        </span>
                        <span>How It Works</span>
                      </Link>
                    </div>
                  </div>
                </div>
              </section>

              {/* Editorial Split Section */}
              <section className="max-w-6xl mx-auto px-gutter-lg pb-section">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-xl items-center">
                  <div className="md:col-span-7 flex flex-col gap-gutter-lg">
                    <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
                      Transparent AI reasoning
                    </h2>
                    <p className="font-headline text-headline-md text-on-surface-variant text-balance">
                      Backed by live web corroboration
                    </p>
                    <p className="font-body text-body-md text-on-surface-variant max-w-prose text-pretty">
                      Every verdict includes red flags, credible signals, manipulation tactics, and
                      direct links to independent fact-checking sources.
                    </p>
                    <div>
                      <button
                        type="button"
                        onClick={handleInspectSampleReport}
                        className="group inline-flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant font-body text-label-lg hover:bg-surface-container-low hover:border-outline transition-all duration-state-change active:scale-[0.98]"
                      >
                        <span
                          className="w-5 h-5 rounded-sm bg-primary text-on-primary inline-flex items-center justify-center transition-transform duration-state-change group-hover:scale-105"
                          aria-hidden="true"
                        >
                          <span className="material-symbols-outlined text-label-md">fact_check</span>
                        </span>
                        <span>Inspect Sample Report</span>
                      </button>
                    </div>
                  </div>

                  <div className="md:col-span-5">
                    <div
                      className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-lg font-label text-label-md text-on-surface-variant overflow-x-auto select-none transition-colors duration-state-change hover:border-outline"
                      aria-hidden="true"
                    >
                      <pre className="leading-relaxed">{`+---[ VERIFICATION ENGINE ]---+
|  INPUT  : URL / CLAIM       |
|  STAGE 1: TEXT EXTRACTION   |
|  STAGE 2: PRE-CHECK SIGNALS |
|  STAGE 3: AI REASONING      |
|  STAGE 4: WEB CORROBORATION |
|  OUTPUT : SCORE [0..100]    |
+-----------------------------+`}</pre>
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}
        </>
      )}
    </Layout>
  );
}
