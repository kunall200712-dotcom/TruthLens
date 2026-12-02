const ENV_API_URL = import.meta.env.VITE_API_URL;
const DEFAULT_API_URL = (
  ENV_API_URL !== undefined ? ENV_API_URL : 'http://localhost:8000'
).replace(/\/+$/, '');
export const LIVE_RENDER_API_URL = 'https://truthlens-api-4vou.onrender.com';
const STORAGE_KEY = 'truthlens_api_url_override';

export function getApiBaseUrl() {
  try {
    const override = window.sessionStorage.getItem(STORAGE_KEY);
    if (override) return override.replace(/\/+$/, '');
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_API_URL;
}

export function setApiBaseUrlOverride(url) {
  try {
    if (!url) {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(STORAGE_KEY, url.replace(/\/+$/, ''));
    }
  } catch {
    // Ignore storage access errors
  }
}

export function getDefaultApiBaseUrl() {
  return DEFAULT_API_URL;
}

async function safeJson(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function sleepWithSignal(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    }
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function singleAnalyzeAttempt(baseUrl, trimmed, signal) {
  let response;

  try {
    response = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: trimmed }),
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw err;
    }
    const netErr = new Error(
      'No connection. Check your internet or backend server and try again.'
    );
    netErr.retryable = true;
    throw netErr;
  }

  const data = await safeJson(response);

  if (response.status === 400 || response.status === 422) {
    const detail =
      typeof data?.detail === 'string'
        ? data.detail
        : Array.isArray(data?.detail)
          ? data.detail[0]?.msg
          : null;
    const valErr = new Error(detail || 'Invalid input. Please check your text and try again.');
    valErr.retryable = false;
    throw valErr;
  }

  if (response.status === 502 || response.status === 503 || response.status === 504 || response.status === 429) {
    const detail = data?.detail || '';
    if (response.status === 503 && /fetch|url|extract|scrape/i.test(detail)) {
      const urlErr = new Error('Could not fetch this URL. Please paste the article text instead.');
      urlErr.retryable = false;
      throw urlErr;
    }
    const svcErr = new Error('Analysis temporarily unavailable. Please try again in a moment.');
    svcErr.retryable = true;
    throw svcErr;
  }

  if (!response.ok) {
    const httpErr = new Error(`Unexpected error (HTTP ${response.status}). Please try again.`);
    httpErr.retryable = response.status >= 500;
    throw httpErr;
  }

  if (!data || typeof data !== 'object') {
    const parseErr = new Error('Received an invalid response from the analysis server.');
    parseErr.retryable = true;
    throw parseErr;
  }

  return data;
}

/**
 * Sends article text, headline, or URL to the TruthLens analysis pipeline,
 * automatically retrying transient connection, cold-start, or 503 errors.
 * @param {string} input
 * @param {{ signal?: AbortSignal, maxRetries?: number, onRetry?: (info: { attempt: number, maxAttempts: number }) => void }} [options]
 * @returns {Promise<object>}
 */
export async function analyzeContent(input, options = {}) {
  const baseUrl = getApiBaseUrl();
  const trimmed = (input || '').trim();
  const maxRetries = options.maxRetries ?? 2;
  const maxAttempts = maxRetries + 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const data = await singleAnalyzeAttempt(baseUrl, trimmed, options.signal);

      const isTransientAiFailure =
        data?.verdict === 'Unverifiable' &&
        typeof data?.reasoning === 'string' &&
        data.reasoning.startsWith('Both AI analysis providers returned errors');

      if (isTransientAiFailure && attempt < maxAttempts) {
        if (options.onRetry) {
          options.onRetry({ attempt: attempt + 1, maxAttempts });
        }
        await sleepWithSignal(1500, options.signal);
        continue;
      }

      return data;
    } catch (err) {
      if (err?.name === 'AbortError' || !err?.retryable || attempt >= maxAttempts) {
        throw err;
      }
      if (options.onRetry) {
        options.onRetry({ attempt: attempt + 1, maxAttempts });
      }
      await sleepWithSignal(1800 * attempt, options.signal);
    }
  }

  throw new Error('Analysis failed after multiple attempts. Please try again.');
}

/**
 * Checks whether the TruthLens FastAPI backend is reachable.
 * @param {{ timeoutMs?: number }} [options]
 * @returns {Promise<{ ok: boolean, version?: string, uptimeSeconds?: number, historyCount?: number, providers?: object }>}
 */
export async function checkBackendHealth(options = {}) {
  const baseUrl = getApiBaseUrl();
  const timeoutMs = options.timeoutMs ?? 8000;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${baseUrl}/api/health`, {
      signal: controller.signal,
    });
    if (!response.ok) {
      return { ok: false };
    }
    const data = await safeJson(response);
    return {
      ok: true,
      version: data?.version || '1.0.0',
      uptimeSeconds: data?.uptime_seconds ?? 0,
      historyCount: data?.history_count,
      providers: data?.providers || null,
    };
  } catch {
    return { ok: false };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Retrieves up to 20 recent analyses cached in server memory (newest first).
 * @returns {Promise<Array<object>>}
 */
export async function getHistory() {
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(`${baseUrl}/api/history`);
    if (!response.ok) return [];
    const data = await safeJson(response);
    return Array.isArray(data?.analyses) ? data.analyses : [];
  } catch {
    return [];
  }
}

/**
 * Retrieves a single cached analysis by ID from the backend.
 * @param {string} analysisId
 * @returns {Promise<object | null>}
 */
export async function getHistoryItem(analysisId) {
  if (!analysisId) return null;
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(
      `${baseUrl}/api/history/${encodeURIComponent(analysisId)}`
    );
    if (!response.ok) return null;
    return await safeJson(response);
  } catch {
    return null;
  }
}

/**
 * Deletes a single cached analysis by ID from the backend.
 * @param {string} analysisId
 * @returns {Promise<boolean>}
 */
export async function deleteHistoryItem(analysisId) {
  if (!analysisId) return false;
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(
      `${baseUrl}/api/history/${encodeURIComponent(analysisId)}`,
      { method: 'DELETE' }
    );
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Clears the backend in-memory history cache.
 * @returns {Promise<boolean>}
 */
export async function clearHistory() {
  const baseUrl = getApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/history`, {
    method: 'DELETE',
  });
  return response.ok;
}
