const API_BASE_URL = (
  import.meta.env.VITE_API_URL !== undefined
    ? import.meta.env.VITE_API_URL
    : 'http://localhost:8000'
).replace(/\/+$/, '');

export function getApiBaseUrl() {
  return API_BASE_URL;
}

async function parseJsonSafe(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export async function analyzeContent(input, signal) {
  const response = await fetch(`${API_BASE_URL}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ input }),
    signal,
  });

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    const detail =
      data?.detail ||
      data?.error ||
      `Analysis failed with HTTP status ${response.status}`;
    const err = new Error(detail);
    err.status = response.status;
    err.payload = data;
    throw err;
  }

  return data;
}

export async function getHealth(signal) {
  const response = await fetch(`${API_BASE_URL}/api/health`, { signal });
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data?.detail || `Health check failed (${response.status})`);
  }
  return data;
}

export async function getHistory(signal) {
  const response = await fetch(`${API_BASE_URL}/api/history`, { signal });
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data?.detail || `Failed to load history (${response.status})`);
  }
  return Array.isArray(data?.analyses) ? data.analyses : [];
}

export async function getHistoryItem(analysisId, signal) {
  const response = await fetch(
    `${API_BASE_URL}/api/history/${encodeURIComponent(analysisId)}`,
    { signal }
  );
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data?.detail || `Analysis not found (${response.status})`);
  }
  return data;
}

export async function deleteHistoryItem(analysisId) {
  const response = await fetch(
    `${API_BASE_URL}/api/history/${encodeURIComponent(analysisId)}`,
    { method: 'DELETE' }
  );
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data?.detail || `Failed to delete analysis (${response.status})`);
  }
  return data;
}

export async function clearHistory() {
  const response = await fetch(`${API_BASE_URL}/api/history`, {
    method: 'DELETE',
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data?.detail || `Failed to clear history (${response.status})`);
  }
  return data;
}
