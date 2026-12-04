import { useCallback, useEffect, useState } from 'react';
import {
  clearHistory as apiClearHistory,
  deleteHistoryItem as apiDeleteHistoryItem,
  getHealth,
  getHistory,
} from '../services/api';
import { TruthLensContext } from './truthLensStore';

export function TruthLensProvider({ children }) {
  const [health, setHealth] = useState({
    loading: true,
    online: false,
    data: null,
    error: null,
  });
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [latestResult, setLatestResult] = useState(null);

  const refreshHealth = useCallback(async () => {
    try {
      const data = await getHealth();
      setHealth({ loading: false, online: true, data, error: null });
      return data;
    } catch (err) {
      setHealth({ loading: false, online: false, data: null, error: err.message });
      return null;
    }
  }, []);

  const refreshHistory = useCallback(async () => {
    try {
      const items = await getHistory();
      setHistory(items);
      setHistoryLoading(false);
      return items;
    } catch {
      setHistoryLoading(false);
      return [];
    }
  }, []);

  useEffect(() => {
    refreshHealth();
    refreshHistory();

    const interval = setInterval(() => {
      refreshHealth();
    }, 30000);

    return () => clearInterval(interval);
  }, [refreshHealth, refreshHistory]);

  const recordAnalysis = useCallback((result) => {
    if (!result) return;
    setLatestResult(result);
    setHistory((prev) => {
      const filtered = prev.filter((item) => item.analysis_id !== result.analysis_id);
      return [result, ...filtered].slice(0, 20);
    });
    refreshHealth();
  }, [refreshHealth]);

  const removeHistoryItem = useCallback(async (analysisId) => {
    await apiDeleteHistoryItem(analysisId);
    setHistory((prev) => prev.filter((item) => item.analysis_id !== analysisId));
    setLatestResult((prev) => (prev?.analysis_id === analysisId ? null : prev));
    refreshHealth();
  }, [refreshHealth]);

  const clearAllHistory = useCallback(async () => {
    await apiClearHistory();
    setHistory([]);
    setLatestResult(null);
    refreshHealth();
  }, [refreshHealth]);

  return (
    <TruthLensContext.Provider
      value={{
        health,
        history,
        historyLoading,
        latestResult,
        setLatestResult,
        recordAnalysis,
        refreshHealth,
        refreshHistory,
        removeHistoryItem,
        clearAllHistory,
      }}
    >
      {children}
    </TruthLensContext.Provider>
  );
}
