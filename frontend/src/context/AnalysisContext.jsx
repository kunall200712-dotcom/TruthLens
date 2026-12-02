import { useCallback, useEffect, useState } from 'react';
import {
  checkBackendHealth,
  clearHistory as clearHistoryApi,
  deleteHistoryItem as deleteHistoryItemApi,
  getApiBaseUrl,
  getHistory,
  getHistoryItem,
  setApiBaseUrlOverride,
} from '../services/api';
import { AnalysisContext } from './analysisContextStore';

export function AnalysisProvider({ children }) {
  const [currentResult, setCurrentResult] = useState(null);
  const [lastInput, setLastInput] = useState('');
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [apiBaseUrl, setApiBaseUrl] = useState(() => getApiBaseUrl());
  const [health, setHealth] = useState({
    status: 'checking', // 'checking' | 'online' | 'starting' | 'offline'
    version: '1.0.0',
    uptimeSeconds: 0,
    providers: null,
  });

  const refreshHealth = useCallback(async () => {
    setHealth((prev) => ({
      ...prev,
      status: prev.status === 'online' ? 'online' : 'checking',
    }));

    const coldStartTimer = setTimeout(() => {
      setHealth((prev) =>
        prev.status === 'checking' ? { ...prev, status: 'starting' } : prev
      );
    }, 5000);

    const res = await checkBackendHealth({ timeoutMs: 40000 });
    clearTimeout(coldStartTimer);

    if (res.ok) {
      setHealth({
        status: 'online',
        version: res.version || '1.0.0',
        uptimeSeconds: res.uptimeSeconds || 0,
        providers: res.providers || null,
      });
    } else {
      setHealth((prev) => ({ ...prev, status: 'offline', providers: null }));
    }
    return res.ok;
  }, []);

  const fetchHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const serverItems = await getHistory();
      setHistory((prev) => {
        const merged = new Map();
        for (const item of serverItems) {
          if (item?.analysis_id) merged.set(item.analysis_id, item);
        }
        for (const item of prev) {
          if (item?.analysis_id && !merged.has(item.analysis_id)) {
            merged.set(item.analysis_id, item);
          }
        }
        return Array.from(merged.values()).slice(0, 20);
      });
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const addResultToHistory = useCallback((result, sourceInput) => {
    if (!result) return;
    const enriched =
      sourceInput && sourceInput.startsWith('http') && !result.source_url
        ? { ...result, source_url: sourceInput.trim() }
        : result;

    setCurrentResult(enriched);
    setHistory((prev) => {
      const filtered = prev.filter((item) => item.analysis_id !== enriched.analysis_id);
      return [enriched, ...filtered].slice(0, 20);
    });
  }, []);

  const loadHistoryItemById = useCallback(
    async (analysisId) => {
      if (!analysisId) return null;
      const inMemory = history.find((item) => item.analysis_id === analysisId);
      if (inMemory) {
        setCurrentResult(inMemory);
        return inMemory;
      }
      const remoteItem = await getHistoryItem(analysisId);
      if (remoteItem) {
        setCurrentResult(remoteItem);
        return remoteItem;
      }
      return null;
    },
    [history]
  );

  const removeHistoryItem = useCallback(
    async (analysisId) => {
      if (!analysisId) return;
      await deleteHistoryItemApi(analysisId);
      setHistory((prev) => prev.filter((item) => item.analysis_id !== analysisId));
      if (currentResult?.analysis_id === analysisId) {
        setCurrentResult(null);
      }
    },
    [currentResult]
  );

  const clearAllHistory = useCallback(async () => {
    try {
      await clearHistoryApi();
    } catch {
      // Clear local session cache even if server is offline
    }
    setHistory([]);
  }, []);

  const switchApiTarget = useCallback(
    async (newUrl) => {
      setApiBaseUrlOverride(newUrl);
      setApiBaseUrl(getApiBaseUrl());
      setHealth((prev) => ({ ...prev, status: 'checking' }));
      await refreshHealth();
      await fetchHistory();
    },
    [refreshHealth, fetchHistory]
  );

  useEffect(() => {
    refreshHealth();
    fetchHistory();
  }, [refreshHealth, fetchHistory]);

  return (
    <AnalysisContext.Provider
      value={{
        currentResult,
        setCurrentResult,
        lastInput,
        setLastInput,
        history,
        historyLoading,
        fetchHistory,
        addResultToHistory,
        loadHistoryItemById,
        removeHistoryItem,
        clearAllHistory,
        health,
        refreshHealth,
        apiBaseUrl,
        switchApiTarget,
      }}
    >
      {children}
    </AnalysisContext.Provider>
  );
}
