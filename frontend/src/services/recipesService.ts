import api from './apiClient';
import { Recipe, MorphedRecipe, RecipeFilters } from '../store/slices/recipesSlice';

// ─── RECIPES SERVICE ─────────────────────────────────────────────────────────
export const recipesService = {
  async getRecipes(filters: RecipeFilters): Promise<Recipe[]> {
    const params: Record<string, string | number | boolean> = {};

    if (filters.cuisine)     params.cuisine = filters.cuisine;
    if (filters.moodTag)     params.moodTag = filters.moodTag;
    if (filters.maxCost !== null) params.maxCost = filters.maxCost;
    if (filters.tier)        params.tier = filters.tier;
    if (filters.pantryOnly)  params.pantryOnly = true;

    const response = await api.get<Recipe[]>('/recipes', { params });
    return response.data;
  },

  async getRecipeById(recipeId: string): Promise<Recipe> {
    const response = await api.get<Recipe>(`/recipes/${recipeId}`);
    return response.data;
  },

  // ── Recipe Morpher AI: adapts a heritage dish to a target country ──
  async morphRecipe(
    recipeId: string,
    userNationality: string,
    targetCountry: string
  ): Promise<MorphedRecipe> {
    const response = await api.post<MorphedRecipe>(
      '/recipes/morph',
      { recipeId, userNationality, targetCountry },
      { timeout: 60000 } // 60s timeout — AI call takes longer
    );
    return response.data;
  },

  // ── Basic meals for budget rebalancing: sorted by protein, lowest cost ──
  async getBasicMeals(
    maxCost: number,
    count: number,
    pantryItemIds: string[]
  ): Promise<Recipe[]> {
    const response = await api.post<Recipe[]>(
      '/recipes/basic-meals',
      { maxCost, count, pantryItemIds }
    );
    return response.data;
  },
};
