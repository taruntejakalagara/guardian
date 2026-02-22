import { useState, useEffect, useRef } from 'react';
import api from '../services/apiClient';

// ─── TYPES (mirror the backend GuardianSuggestion envelope) ──────────────────

export interface InterventionRecipe {
  id:                   string;
  name:                 string;
  cuisine:              string;
  tier:                 'basic' | 'standard' | 'premium';
  costPerServing:       number;
  assemblyTimeMinutes:  number;
  ingredients:          { name: string; isOptional: boolean; inPantry: boolean }[];
}

export interface GuardianSuggestion {
  triggered:     boolean;
  triggerReason: 'workplace' | 'none';
  storeName:     string;
  textualHook:   string;
  recipes:       InterventionRecipe[];
  context: {
    currentTime:  string;
    currentHour:  number;
    gpsAvailable: boolean;
    lat:          number | null;
    lng:          number | null;
  };
}

// ─── HOOK ────────────────────────────────────────────────────────────────────
export function useWelcomeIntervention() {
  const [suggestion, setSuggestion] = useState<GuardianSuggestion | null>(null);
  const [isLoading, setIsLoading]   = useState(true);
  const cancelRef                   = useRef(false);

  useEffect(() => {
    cancelRef.current = false;

    (async () => {
      try {
        const res = await api.post<GuardianSuggestion>('/ai/intervention', {});
        if (!cancelRef.current) {
          setSuggestion(res.data);
        }
      } catch {
        // Non-critical — card simply won't render
      } finally {
        if (!cancelRef.current) setIsLoading(false);
      }
    })();

    return () => { cancelRef.current = true; };
  }, []);

  return { suggestion, isLoading };
}
