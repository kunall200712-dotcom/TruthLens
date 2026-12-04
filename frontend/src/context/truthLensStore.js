import { createContext, useContext } from 'react';

export const TruthLensContext = createContext(null);

export function useTruthLens() {
  const ctx = useContext(TruthLensContext);
  if (!ctx) {
    throw new Error('useTruthLens must be used within a TruthLensProvider');
  }
  return ctx;
}
