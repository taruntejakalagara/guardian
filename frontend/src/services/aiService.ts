import api from './apiClient';

// ─── TYPES ───────────────────────────────────────────────────────────────────
export interface AITopPick {
  recipeId: string;
  recipeName: string;
  reason: string;
  matchScore: number;
}

export interface AIBudgetInsight {
  severity: 'ok' | 'warning' | 'critical';
  message: string;
}

export interface AIPantryInsight {
  message: string;
  urgentItems: string[];
}

export interface AIMoodInsight {
  message: string;
  recommendedNutrients: string[];
}

export interface AISuggestion {
  topPick: AITopPick;
  budgetInsight: AIBudgetInsight;
  pantryInsight: AIPantryInsight;
  moodInsight: AIMoodInsight;
  conversationalTip: string;
}

// ─── AI SERVICE ──────────────────────────────────────────────────────────────
export const aiService = {
  async getSuggestion(): Promise<AISuggestion> {
    const response = await api.post<AISuggestion>('/ai/suggest', {}, { timeout: 30000 });
    return response.data;
  },
};
