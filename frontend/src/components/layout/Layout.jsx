import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAnalysis } from '../../context/analysisContextStore';
import { getDefaultApiBaseUrl, LIVE_RENDER_API_URL } from '../../services/api';
import AmbientBackground from './AmbientBackground';

function BrandMark() {
  return (
    <span
      className="w-8 h-8 rounded bg-primary text-on-primary inline-flex items-center justify-center shrink-0"
      aria-hidden="true"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-4-4" />
        <circle cx="11" cy="11" r="2.2" fill="currentColor" stroke="none" />
      </svg>
    </span>
  );
}

function getHealthBadgeMeta(status) {
  if (status === 'online') {
    return { dotClass: 'bg-verdict-real', label: 'API: OK' };
  }
  if (status === 'starting' || status === 'checking') {
    return { dotClass: 'bg-verdict-misleading animate-pulse', label: 'API: CHECK' };
  }
  return { dotClass: 'bg-verdict-fake', label: 'API: OFF' };
}

export default function Layout({ children, onBrandClick }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { health, refreshHealth, apiBaseUrl, switchApiTarget } = useAnalysis();
  const location = useLocation();
  const healthMeta = getHealthBadgeMeta(health.status);
  const isUsingLiveRender = apiBaseUrl === LIVE_RENDER_API_URL;
  const defaultApiUrl = getDefaultApiBaseUrl();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const navItems = [
    {
      to: '/',
      label: 'Analyze',
      isActive: location.pathname === '/' || location.pathname.startsWith('/results'),
    },
    { to: '/history', label: 'History', isActive: location.pathname === '/history' },
    { to: '/about', label: 'About', isActive: location.pathname === '/about' },
  ];

  const displayApiTarget = apiBaseUrl || 'same-origin (/api)';
  const uptimeLabel =
    health.status === 'online'
      ? `Backend online (${displayApiTarget} · v${health.version} · uptime ${health.uptimeSeconds}s)`
      : health.status === 'offline'
        ? `Backend unreachable (${displayApiTarget})`
        : `Checking backend health (${displayApiTarget})`;

  return (
    <div className="relative min-h-screen flex flex-col">
      <AmbientBackground />

      {/* Global Sticky Navbar */}
      <header className="sticky top-0 z-40 bg-surface-container-lowest/90 backdrop-blur-md border-b border-outline-variant">
        <div className="max-w-6xl mx-auto px-gutter-lg h-16 flex items-center justify-between gap-gutter-md">
          <Link
            to="/"
            onClick={() => {
              setMobileOpen(false);
              if (onBrandClick) onBrandClick();
            }}
            className="inline-flex items-center gap-gutter-sm text-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded"
          >
            <BrandMark />
            <span className="font-headline text-title-md text-on-surface">TruthLens</span>
          </Link>

          <nav className="hidden md:flex items-center gap-gutter-xl" aria-label="Primary navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => {
                  if (item.to === '/' && onBrandClick) onBrandClick();
                }}
                className={
                  item.isActive
                    ? 'font-body text-label-lg text-on-surface border-b-2 border-primary py-1'
                    : 'font-body text-label-lg text-on-surface-variant hover:text-on-surface transition-colors duration-state-change py-1'
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-gutter-sm">
            <span
              role="status"
              title={uptimeLabel}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant text-on-surface font-label text-label-md"
            >
              <span className={`w-2 h-2 rounded-full ${healthMeta.dotClass}`} aria-hidden="true" />
              <span className="hidden sm:inline">{healthMeta.label}</span>
            </span>

            <button
              type="button"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((open) => !open)}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded bg-surface-container-lowest text-on-surface border border-outline-variant"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {mobileOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-outline-variant bg-surface-container-lowest px-gutter-lg py-gutter-md">
            <nav className="flex flex-col gap-gutter-sm" aria-label="Mobile navigation">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => {
                    setMobileOpen(false);
                    if (item.to === '/' && onBrandClick) onBrandClick();
                  }}
                  className={
                    item.isActive
                      ? 'font-body text-label-lg text-on-surface py-1.5'
                      : 'font-body text-label-lg text-on-surface-variant hover:text-on-surface py-1.5'
                  }
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        )}
      </header>

      {/* Cold-start or Offline Backend Banner */}
      {health.status === 'starting' && (
        <div
          role="status"
          className="relative z-10 bg-surface-container-low border-b border-outline-variant px-gutter-lg py-2.5"
        >
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface">
              Backend is waking up from idle — first request may take 30–40 seconds.
            </span>
          </div>
        </div>
      )}

      {health.status === 'offline' && (
        <div
          role="alert"
          className="relative z-10 bg-surface-container-low border-b border-outline-variant px-gutter-lg py-2.5"
        >
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-verdict-fake-text">
              Backend API unreachable at {displayApiTarget}.{' '}
              {defaultApiUrl ? 'Start the FastAPI server or switch target.' : 'Render may still be waking up.'}
            </span>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              {!isUsingLiveRender &&
                defaultApiUrl &&
                defaultApiUrl !== LIVE_RENDER_API_URL && (
                <button
                  type="button"
                  onClick={() => switchApiTarget(LIVE_RENDER_API_URL)}
                  className="inline-flex items-center gap-gutter-xs px-3 py-1 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 transition-opacity duration-state-change"
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    cloud
                  </span>
                  <span>Use Live Render API</span>
                </button>
              )}
              {isUsingLiveRender && (
                <button
                  type="button"
                  onClick={() => switchApiTarget(null)}
                  className="inline-flex items-center gap-gutter-xs px-3 py-1 rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-label-md hover:bg-surface-container transition-colors duration-state-change"
                >
                  <span>Use Localhost</span>
                </button>
              )}
              <button
                type="button"
                onClick={refreshHealth}
                className="inline-flex items-center gap-gutter-xs px-3 py-1 rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-label-md hover:bg-surface-container transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  refresh
                </span>
                <span>Retry Connection</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="relative z-10 flex-1">{children}</main>

      {/* Global Footer */}
      <footer className="relative z-10 border-t border-outline-variant bg-surface-container-lowest/90 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-gutter-lg py-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="font-headline text-title-md text-on-surface">TruthLens</span>
            <span className="text-on-surface-variant font-body text-body-md">
              — See Through the Noise
            </span>
          </div>
          <div className="flex items-center gap-gutter-lg">
            <Link
              to="/"
              onClick={() => {
                if (onBrandClick) onBrandClick();
              }}
              className="font-body text-body-md text-on-surface-variant hover:text-on-surface"
            >
              Analyze
            </Link>
            <Link
              to="/about"
              className="font-body text-body-md text-on-surface-variant hover:text-on-surface"
            >
              About
            </Link>
            <span className="font-label text-label-md text-on-surface-variant">
              API v{health.version} · {health.status === 'online' ? 'Online' : health.status === 'offline' ? 'Offline' : 'Checking'}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
