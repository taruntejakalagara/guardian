import apiClient from './apiClient';

export interface UserStatus {
  needsOnboarding: boolean;
  user: {
    name: string;
    nationality: string | null;
    hasNationality: boolean;
    hasBudget: boolean;
    hasPantryItems: boolean;
    pantryCount: number;
  };
}

export interface WeeklyPlan {
  weeklyPlan: Array<{
    recipeId: string;
    name: string;
    cuisine: string;
    tier: string;
    cost: number;
    prepTime: number;
    cookTime: number;
    ingredients: Array<{
      name: string;
      quantity: number;
      unit: string;
      isOptional: boolean;
      inPantry: boolean;
    }>;
    missingCount: number;
  }>;
  budgetPerMeal: number;
  totalBudget: number;
}

export interface MissingIngredientsResponse {
  missingIngredients: Record<string, Array<{
    name: string;
    quantity: number;
    unit: string;
  }>>;
  totalCount: number;
}

export const onboardingService = {
  async checkUserStatus(): Promise<UserStatus> {
    const response = await apiClient.get('/onboarding/status');
    return response.data;
  },

  async generateWeeklyPlan(nationality: string, budgetLimit: number): Promise<WeeklyPlan> {
    const response = await apiClient.post('/onboarding/weekly-plan', {
      nationality,
      budgetLimit,
    });
    return response.data;
  },

  async getMissingIngredients(recipeIds: string[]): Promise<MissingIngredientsResponse> {
    const response = await apiClient.post('/onboarding/missing-ingredients', {
      recipeIds,
    });
    return response.data;
  },
};
