import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTruthLens } from '../context/truthLensStore';
import { analyzeContent } from '../services/api';

const SAMPLES = {
  credible:
    'NASA astronomers using the James Webb Space Telescope reported peer-reviewed near-infrared spectroscopy confirming carbon dioxide and methane absorption signatures in exoplanet K2-18 b, according to data published by the Space Telescope Science Institute and confirmed by Reuters science correspondents.',
  hoax:
    'SHOCKING: Government scientists secretly admit drinking tap water after midnight causes instant memory loss — share before this gets deleted!',
  misleading:
    'Global renewable energy output fell 40% overnight after new grid regulations took effect last Tuesday, leaving major cities without power.',
};

const SCAN_STEPS = [
  'Extracting content & domain metadata',
  'Running TF-IDF + Logistic Regression ML classifier',
  'Cross-checking key claims against web sources',
  'Synthesizing credibility verdict & manipulation signals',
];

function detectInputKind(raw) {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return { label: 'Ready for Input', icon: 'edit_note' };
  if (/^https?:\/\/\S+/i.test(trimmed)) return { label: 'URL Detected', icon: 'link' };
  if (trimmed.length > 260) return { label: 'Full Article', icon: 'article' };
  return { label: 'Short Claim', icon: 'short_text' };
}

export default function HomePage() {
  const navigate = useNavigate();
  const { recordAnalysis } = useTruthLens();
  const textareaRef = useRef(null);
  const abortRef = useRef(null);

  const [input, setInput] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [completedSteps, setCompletedSteps] = useState(1);
  const [errorMessage, setErrorMessage] = useState('');

  const trimmedLen = input.trim().length;
  const isValid = trimmedLen >= 10;
  const inputKind = detectInputKind(input);

  useEffect(() => {
    if (!isScanning) {
      setCompletedSteps(1);
      return undefined;
    }

    const timer = setInterval(() => {
      setCompletedSteps((prev) => (prev < SCAN_STEPS.length ? prev + 1 : prev));
    }, 850);

    return () => clearInterval(timer);
  }, [isScanning]);

  useEffect(() => {
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, []);

  async function handlePaste() {
    setErrorMessage('');
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text) {
          setInput(text);
          textareaRef.current?.focus();
          return;
        }
      }
    } catch {
      // Clipboard read not permitted; fall back cleanly to sample
    }
    setInput(SAMPLES.credible);
    textareaRef.current?.focus();
  }

  function handleClear() {
    setInput('');
    setErrorMessage('');
    textareaRef.current?.focus();
  }

  function handleSample(key) {
    if (SAMPLES[key]) {
      setInput(SAMPLES[key]);
      setErrorMessage('');
      textareaRef.current?.focus();
    }
  }

  async function handleAnalyze() {
    if (!isValid || isScanning) return;
    setErrorMessage('');
    setIsScanning(true);
    setCompletedSteps(1);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await analyzeContent(input.trim(), controller.signal);
      setCompletedSteps(SCAN_STEPS.length);
      recordAnalysis(result);
      navigate(`/results/${encodeURIComponent(result.analysis_id)}`, {
        state: { result },
      });
    } catch (err) {
      if (err.name === 'AbortError') {
        return;
      }
      setErrorMessage(
        err.message || 'Could not complete analysis. Ensure the TruthLens backend is running.'
      );
      setIsScanning(false);
    } finally {
      abortRef.current = null;
    }
  }

  function handleCancelScan() {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setIsScanning(false);
  }

  function handleKeyDown(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && isValid && !isScanning) {
      e.preventDefault();
      handleAnalyze();
    }
  }

  return (
    <main
      id="analyze"
      className="flex-1 w-full max-w-6xl mx-auto px-gutter-md sm:px-gutter-lg pt-12 sm:pt-16 pb-20 flex flex-col items-center gap-12 animate-surface-enter"
    >
      {/* Hero Header */}
      <section className="max-w-2xl text-center flex flex-col items-center gap-gutter-md">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-bright border border-light-outline-variant text-light-secondary">
          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
            fact_check
          </span>
          <span className="font-label text-label-md">AI + ML Misinformation Forensics</span>
        </span>

        <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
          Verify Any Claim, Headline, or Article in Seconds.
        </h1>

        <p className="font-body text-body-lg text-light-on-surface-variant max-w-xl text-pretty">
          Multi-signal verification combining trained ML classification, AI reasoning, domain reputation, and live web corroboration.
        </p>
      </section>

      {/* Unified Smart Input Card OR Live Scanning State */}
      {!isScanning ? (
        <section aria-label="Content verification composer" className="w-full max-w-3xl">
          <div className="w-full rounded-lg bg-light-surface-bright border border-light-outline-variant p-5 flex flex-col gap-3 transition-colors duration-state-change ease-state-change focus-within:border-light-primary focus-within:ring-2 focus-within:ring-light-primary/20">
            {/* Top Micro-Bar */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-light-outline-variant/60">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-surface-container text-light-on-surface-variant">
                  <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                    {inputKind.icon}
                  </span>
                  <span className="font-label text-label-md">{inputKind.label}</span>
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePaste}
                  className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded bg-transparent text-light-on-surface-variant hover:bg-light-surface-container active:scale-95 transition-transform duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    content_paste
                  </span>
                  <span className="font-label text-label-md">Paste</span>
                </button>

                {input.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex items-center justify-center gap-1 h-8 px-3 rounded bg-transparent text-light-on-surface-variant hover:bg-light-surface-container active:scale-95 transition-transform duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      close
                    </span>
                    <span className="font-label text-label-md">Clear</span>
                  </button>
                )}
              </div>
            </div>

            {/* Textarea */}
            <label htmlFor="claim-input" className="sr-only">
              Paste a URL, headline, or full article text to verify
            </label>
            <textarea
              ref={textareaRef}
              id="claim-input"
              rows={5}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              onKeyDown={handleKeyDown}
              placeholder="Paste a news URL, viral claim, headline, or full article excerpt to run forensic verification..."
              className="w-full min-h-[140px] max-h-[320px] resize-y border-0 bg-transparent p-0 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:ring-0 focus:outline-none"
            />

            {/* Bottom Action Footer */}
            <footer className="pt-3 border-t border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className={`font-mono text-mono-sm tabular-nums ${
                    isValid ? 'text-verdict-real' : 'text-light-on-surface-variant'
                  }`}
                >
                  {trimmedLen} / 10+ chars
                </span>
                <span className="hidden sm:inline text-light-outline-variant" aria-hidden="true">
                  |
                </span>
                <span className="hidden sm:inline font-body text-body-sm text-light-outline">
                  Ctrl + Enter to analyze
                </span>
              </div>

              {/* Primary CTA */}
              <button
                type="button"
                disabled={!isValid}
                onClick={handleAnalyze}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-6 rounded-md bg-light-primary text-light-on-primary hover:bg-light-primary-container active:scale-95 transition-all duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 focus-visible:ring-offset-light-surface-bright disabled:bg-light-surface-container-highest disabled:text-light-on-surface-variant disabled:cursor-not-allowed disabled:active:scale-100"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  travel_explore
                </span>
                <span className="font-label text-label-lg">Analyze Content</span>
              </button>
            </footer>
          </div>

          {/* Inline Error Alert */}
          {errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded bg-verdict-fake-container border border-verdict-fake/30 px-4 py-3 flex items-start gap-2.5 text-on-verdict-fake-container animate-surface-enter"
            >
              <span className="material-symbols-outlined text-title-md shrink-0 mt-0.5" aria-hidden="true">
                error_outline
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-label text-label-md">Analysis Error</p>
                <p className="font-body text-body-sm mt-0.5">{errorMessage}</p>
              </div>
              <button
                type="button"
                aria-label="Dismiss error"
                onClick={() => setErrorMessage('')}
                className="inline-flex items-center justify-center w-7 h-7 rounded-sm hover:bg-verdict-fake/10"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
          )}

          {/* Quick-Test Sample Strip */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <span className="font-body text-body-sm text-light-on-surface-variant mr-1">
              Try a sample:
            </span>

            <button
              type="button"
              onClick={() => handleSample('credible')}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-light-surface-bright text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container active:scale-95 transition-transform duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span className="w-2 h-2 rounded-full bg-verdict-real" aria-hidden="true" />
              <span className="font-label text-label-md">Credible Science Report</span>
            </button>

            <button
              type="button"
              onClick={() => handleSample('hoax')}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-light-surface-bright text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container active:scale-95 transition-transform duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span className="w-2 h-2 rounded-full bg-verdict-fake" aria-hidden="true" />
              <span className="font-label text-label-md">Clickbait Hoax</span>
            </button>

            <button
              type="button"
              onClick={() => handleSample('misleading')}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-light-surface-bright text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container active:scale-95 transition-transform duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span className="w-2 h-2 rounded-full bg-verdict-misleading" aria-hidden="true" />
              <span className="font-label text-label-md">Misleading Stat</span>
            </button>
          </div>
        </section>
      ) : (
        <section aria-live="polite" className="w-full max-w-xl animate-surface-enter">
          <div className="rounded-lg bg-light-surface-bright border border-light-outline-variant p-6 flex flex-col gap-5">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-primary-container text-light-on-primary-container shrink-0">
                <span
                  className="material-symbols-outlined text-headline-md animate-spin"
                  aria-hidden="true"
                >
                  progress_activity
                </span>
              </span>
              <div>
                <h2 className="font-title text-title-lg text-light-on-surface">
                  Running Forensic Pipeline
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Analyzing linguistic signals and cross-checking web sources...
                </p>
              </div>
            </div>

            <ol className="flex flex-col gap-3 border-t border-b border-light-outline-variant py-4">
              {SCAN_STEPS.map((label, idx) => {
                const stepNum = idx + 1;
                const isDone = stepNum <= completedSteps;
                return (
                  <li
                    key={label}
                    className={`flex items-center gap-3 transition-colors duration-state-change ${
                      isDone ? 'text-light-on-surface' : 'text-light-on-surface-variant'
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-title-md ${
                        isDone ? 'text-verdict-real' : 'text-light-outline'
                      }`}
                      aria-hidden="true"
                    >
                      {isDone ? 'check_circle' : 'radio_button_unchecked'}
                    </span>
                    <span className="font-body text-body-md">{label}</span>
                  </li>
                );
              })}
            </ol>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleCancelScan}
                className="inline-flex items-center justify-center h-9 px-4 rounded bg-transparent text-light-on-surface-variant hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <span className="font-label text-label-lg">Cancel Analysis</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Compact Capability Strip */}
      <section
        aria-label="Verification capabilities"
        className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch"
      >
        <article className="h-full rounded-lg bg-light-surface-bright border border-light-outline-variant p-5 flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-primary-container text-light-on-primary-container"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-title-md">psychology</span>
            </span>
            <h2 className="font-title text-title-md text-light-on-surface">Trained ML Model</h2>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
            98.0% benchmark accuracy across 46k labeled articles with transparent keyword weights.
          </p>
        </article>

        <article className="h-full rounded-lg bg-light-surface-bright border border-light-outline-variant p-5 flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-tertiary-container text-light-on-tertiary-container"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-title-md">public</span>
            </span>
            <h2 className="font-title text-title-md text-light-on-surface">Web Corroboration</h2>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
            Extracts verifiable claims and cross-checks them against independent reporting.
          </p>
        </article>

        <article className="h-full rounded-lg bg-light-surface-bright border border-light-outline-variant p-5 flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-secondary-container text-light-on-secondary-container"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-title-md">shield</span>
            </span>
            <h2 className="font-title text-title-md text-light-on-surface">Manipulation &amp; Bias</h2>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
            Surfaces loaded framing, false urgency, and domain reputation signals at a glance.
          </p>
        </article>
      </section>
    </main>
  );
}
