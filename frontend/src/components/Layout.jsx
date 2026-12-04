import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useTruthLens } from '../context/truthLensStore';

export default function Layout() {
  const { health, history, refreshHealth } = useTruthLens();
  const [popoverOpen, setPopoverOpen] = useState(false);
  const popoverRef = useRef(null);
  const buttonRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    function handleOutsideClick(e) {
      if (
        popoverRef.current &&
        buttonRef.current &&
        !popoverRef.current.contains(e.target) &&
        !buttonRef.current.contains(e.target)
      ) {
        setPopoverOpen(false);
      }
    }
    function handleEscape(e) {
      if (e.key === 'Escape') setPopoverOpen(false);
    }
    document.addEventListener('click', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('click', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const providers = health.data?.providers || {};
  const hasFullAi = Boolean(providers.groq || providers.cohere);
  const mlOnline = Boolean(providers.ml_model);
  const webOnline = Boolean(providers.serper || providers.duckduckgo_fallback);

  let statusDotClass = 'bg-light-outline';
  let statusText = 'Checking...';
  if (!health.loading) {
    if (!health.online) {
      statusDotClass = 'bg-verdict-fake';
      statusText = 'API Offline';
    } else if (hasFullAi) {
      statusDotClass = 'bg-verdict-real';
      statusText = 'Engine Ready';
    } else if (mlOnline) {
      statusDotClass = 'bg-verdict-real';
      statusText = 'Local ML Ready';
    } else {
      statusDotClass = 'bg-verdict-mixed';
      statusText = 'Degraded';
    }
  }

  const isAnalyzeActive =
    location.pathname === '/' || location.pathname.startsWith('/results');

  return (
    <div className="min-h-screen flex flex-col relative editorial-grid-bg">
      {/* Global Sticky Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-16 bg-light-surface-container-low/90 backdrop-blur-md border-b border-light-outline-variant">
        <div className="max-w-6xl mx-auto h-full px-gutter-md sm:px-gutter-lg flex items-center justify-between gap-gutter-md">
          {/* Brand Wordmark */}
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded"
          >
            <span
              className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-light-primary text-light-on-primary"
              aria-hidden="true"
            >
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="7" />
                <circle cx="11" cy="11" r="2.5" />
                <line x1="20" y1="20" x2="16.2" y2="16.2" />
              </svg>
            </span>
            <span className="flex items-baseline gap-2">
              <span className="font-headline text-title-lg text-light-on-surface tracking-tight">
                TruthLens
              </span>
              <span className="hidden sm:inline font-mono text-mono-sm text-light-on-surface-variant">
                v{health.data?.version || '2.4'}
              </span>
            </span>
          </Link>

          {/* Center Navigation Links */}
          <nav aria-label="Primary navigation" className="flex items-center gap-0.5 sm:gap-2">
            <Link
              to="/"
              className={`relative inline-flex items-center h-9 px-2.5 sm:px-3.5 rounded transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                isAnalyzeActive
                  ? 'text-light-primary bg-light-surface-container hover:bg-light-surface-container-high'
                  : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container'
              }`}
            >
              <span className="font-label text-label-lg">Analyze</span>
              {isAnalyzeActive && (
                <span
                  className="absolute bottom-0 left-2.5 right-2.5 sm:left-3.5 sm:right-3.5 h-0.5 bg-light-primary rounded-full"
                  aria-hidden="true"
                />
              )}
            </Link>

            <NavLink
              to="/history"
              className={({ isActive }) =>
                `relative inline-flex items-center gap-1.5 sm:gap-2 h-9 px-2.5 sm:px-3.5 rounded transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                  isActive
                    ? 'text-light-primary bg-light-surface-container hover:bg-light-surface-container-high'
                    : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="font-label text-label-lg">History</span>
                  <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-full bg-light-surface-container-highest text-light-on-surface font-mono text-mono-sm tabular-nums">
                    {history.length}
                  </span>
                  {isActive && (
                    <span
                      className="absolute bottom-0 left-2.5 right-2.5 sm:left-3.5 sm:right-3.5 h-0.5 bg-light-primary rounded-full"
                      aria-hidden="true"
                    />
                  )}
                </>
              )}
            </NavLink>

            <NavLink
              to="/about"
              className={({ isActive }) =>
                `relative inline-flex items-center h-9 px-2.5 sm:px-3.5 rounded transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                  isActive
                    ? 'text-light-primary bg-light-surface-container hover:bg-light-surface-container-high'
                    : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="font-label text-label-lg">About</span>
                  {isActive && (
                    <span
                      className="absolute bottom-0 left-2.5 right-2.5 sm:left-3.5 sm:right-3.5 h-0.5 bg-light-primary rounded-full"
                      aria-hidden="true"
                    />
                  )}
                </>
              )}
            </NavLink>
          </nav>

          {/* Right: Backend Health Status Pill + Popover */}
          <div className="relative shrink-0">
            <button
              ref={buttonRef}
              type="button"
              aria-expanded={popoverOpen}
              aria-controls="health-popover"
              onClick={() => setPopoverOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded-full bg-light-surface-bright border border-light-outline-variant hover:bg-light-surface-container transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${statusDotClass}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline font-label text-label-md text-light-on-surface whitespace-nowrap">
                {statusText}
              </span>
              <span
                className={`material-symbols-outlined text-body-md text-light-on-surface-variant transition-transform duration-state-change ${
                  popoverOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              >
                expand_more
              </span>
            </button>

            {popoverOpen && (
              <div
                ref={popoverRef}
                id="health-popover"
                role="region"
                aria-label="Active verification providers"
                className="absolute right-0 mt-2 w-72 rounded-lg bg-light-surface-bright border border-light-outline-variant p-4 shadow-sm z-40 animate-surface-enter"
              >
                <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-light-outline-variant">
                  <span className="font-label text-label-md text-light-on-surface">
                    Pipeline Status
                  </span>
                  <span
                    className={`font-mono text-mono-sm ${
                      health.online ? 'text-verdict-real' : 'text-verdict-fake'
                    }`}
                  >
                    {health.online ? 'GET /api/health 200' : 'API Unreachable'}
                  </span>
                </div>

                {health.online ? (
                  <ul className="flex flex-col gap-2">
                    <li className="flex items-center justify-between">
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        ML Classifier
                      </span>
                      <span
                        className={`font-mono text-mono-sm ${
                          mlOnline ? 'text-verdict-real' : 'text-verdict-fake'
                        }`}
                      >
                        {mlOnline ? 'Online' : 'Offline'}
                      </span>
                    </li>
                    <li className="flex items-center justify-between">
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        Groq Reasoning
                      </span>
                      <span
                        className={`font-mono text-mono-sm ${
                          providers.groq ? 'text-verdict-real' : 'text-light-outline'
                        }`}
                      >
                        {providers.groq ? 'Online' : 'Key Not Set'}
                      </span>
                    </li>
                    <li className="flex items-center justify-between">
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        Cohere Fallback
                      </span>
                      <span
                        className={`font-mono text-mono-sm ${
                          providers.cohere ? 'text-verdict-real' : 'text-light-outline'
                        }`}
                      >
                        {providers.cohere ? 'Online' : 'Key Not Set'}
                      </span>
                    </li>
                    <li className="flex items-center justify-between">
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        Web Corroboration
                      </span>
                      <span
                        className={`font-mono text-mono-sm ${
                          webOnline ? 'text-verdict-real' : 'text-light-outline'
                        }`}
                      >
                        {providers.serper
                          ? 'Serper Live'
                          : providers.duckduckgo_fallback
                            ? 'DDG Fallback'
                            : 'Offline'}
                      </span>
                    </li>
                  </ul>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Cannot connect to the FastAPI backend. Ensure uvicorn is running on port 8000.
                  </p>
                )}

                <div className="pt-3 mt-3 border-t border-light-outline-variant flex items-center justify-between">
                  <span className="font-mono text-mono-sm text-light-outline">
                    {health.online && typeof health.data?.uptime_seconds === 'number'
                      ? `Uptime ${health.data.uptime_seconds}s`
                      : 'Check connection'}
                  </span>
                  <button
                    type="button"
                    onClick={refreshHealth}
                    className="inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm"
                  >
                    <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                      refresh
                    </span>
                    Refresh
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Route Outlet */}
      <Outlet />

      {/* Subtle Editorial Footer */}
      <footer className="border-t border-light-outline-variant bg-light-surface-container/60">
        <div className="max-w-6xl mx-auto px-gutter-md sm:px-gutter-lg py-5 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            TruthLens Forensic Workbench — Multi-signal verification for claims, headlines, and articles.
          </span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant">
            FastAPI Pipeline • /api/analyze
          </span>
        </div>
      </footer>
    </div>
  );
}
