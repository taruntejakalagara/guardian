import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { recipesService } from '../../services/recipesService';
import { MealTier } from './budgetSlice';

// ─── TYPES ───────────────────────────────────────────────────────────────────
export interface Ingredient {
  name: string;
  quantity: string;
  unit: string;
  store?: string;
  price: number;
  aisle?: string;
  inPantry: boolean;
}

export interface Recipe {
  id: string;
  name: string;
  cuisine: string;
  tier: MealTier;
  costPerServing: number;
  servings: number;
  cookTimeMinutes: number;       // Chef Mode
  assemblyTimeMinutes: number;   // Assembly Mode (store-bought shortcuts)
  ingredients: Ingredient[];
  chefInstructions: string[];    // Full cook-from-scratch steps
  assemblyInstructions: string[]; // Quick assembly with store-bought items
  moodTags: string[];            // e.g. "stress-relief", "recovery", "budget-friendly"
  nutritionPer100g: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  };
  imageUrl?: string;
}

export interface MorphedRecipe {
  originalRecipeId: string;
  userNationality: string;
  targetCountry: string;
  adaptedRecipe: Recipe;
  substitutionMap: {
    original: string;
    substitute: string;
    rationale: string;
    localPrice: number;
  }[];
  authenticityScore: number; // 1-10
  confidenceLevel: 'high' | 'medium' | 'low';
}

export interface RecipeFilters {
  cuisine: string | null;       // null = all cuisines
  moodTag: string | null;       // null = all moods
  maxCost: number | null;       // null = no limit
  pantryOnly: boolean;          // only recipes with all ingredients in pantry
  tier: MealTier | null;        // null = all tiers
}

export interface RecipesState {
  // All recipes (fetched from server)
  allRecipes: Recipe[];

  // Filtered view
  filteredRecipes: Recipe[];
  filters: RecipeFilters;

  // Currently selected recipe
  selectedRecipe: Recipe | null;

  // Chef vs Assembly mode toggle
  assemblyMode: boolean;

  // Morphed recipes cache
  morphedRecipes: MorphedRecipe[];

  // Async
  isLoading: boolean;
  isMorphing: boolean;
  error: string | null;
}

// ─── ASYNC THUNKS ────────────────────────────────────────────────────────────
export const fetchRecipes = createAsyncThunk(
  'recipes/fetch',
  async (filters: RecipeFilters, { rejectWithValue }) => {
    try {
      return await recipesService.getRecipes(filters);
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch recipes');
    }
  }
);

export const morphRecipe = createAsyncThunk(
  'recipes/morph',
  async (
    { recipeId, userNationality, targetCountry }: {
      recipeId: string;
      userNationality: string;
      targetCountry: string;
    },
    { rejectWithValue }
  ) => {
    try {
      return await recipesService.morphRecipe(recipeId, userNationality, targetCountry);
    } catch (error: any) {
      return rejectWithValue(error.message || 'Recipe morphing failed');
    }
  }
);

export const fetchBasicMeals = createAsyncThunk(
  'recipes/fetchBasicMeals',
  async({ maxCost, count, pantryItemIds }: { maxCost: number; count: number; pantryItemIds: string[] }, { rejectWithValue }) => {
    try {
      return await recipesService.getBasicMeals(maxCost, count, pantryItemIds);
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch basic meals');
    }
  }
);

// ─── HELPER: Apply filters client-side ───────────────────────────────────────
function applyFilters(recipes: Recipe[], filters: RecipeFilters): Recipe[] {
  return recipes.filter((recipe) => {
    if (filters.cuisine && recipe.cuisine !== filters.cuisine) return false;
    if (filters.moodTag && !recipe.moodTags.includes(filters.moodTag)) return false;
    if (filters.maxCost !== null && (recipe.estimatedCost ?? recipe.costPerServing ?? 0) > filters.maxCost) return false;
    if (filters.tier && recipe.tier !== filters.tier) return false;
    if (filters.pantryOnly) {
      if (!recipe.ingredients || recipe.ingredients.length === 0) return false;
      const allInPantry = recipe.ingredients.every((ing) => ing.inPantry);
      if (!allInPantry) return false;
    }
    return true;
  });
}

// ─── SLICE ───────────────────────────────────────────────────────────────────
const initialFilters: RecipeFilters = {
  cuisine: null,
  moodTag: null,
  maxCost: null,
  pantryOnly: false,
  tier: null,
};

const initialState: RecipesState = {
  allRecipes: [],
  filteredRecipes: [],
  filters: initialFilters,
  selectedRecipe: null,
  assemblyMode: false,
  morphedRecipes: [],
  isLoading: false,
  isMorphing: false,
  error: null,
};

const recipesSlice = createSlice({
  name: 'recipes',
  initialState,
  reducers: {
    // ── Filters ──
    setCuisine: (state, action: PayloadAction<string | null>) => {
      state.filters.cuisine = action.payload;
      state.filteredRecipes = applyFilters(state.allRecipes, state.filters);
    },
    setMoodTag: (state, action: PayloadAction<string | null>) => {
      state.filters.moodTag = action.payload;
      state.filteredRecipes = applyFilters(state.allRecipes, state.filters);
    },
    setMaxCost: (state, action: PayloadAction<number | null>) => {
      state.filters.maxCost = action.payload;
      state.filteredRecipes = applyFilters(state.allRecipes, state.filters);
    },
    setPantryOnly: (state, action: PayloadAction<boolean>) => {
      state.filters.pantryOnly = action.payload;
      state.filteredRecipes = applyFilters(state.allRecipes, state.filters);
    },
    setTier: (state, action: PayloadAction<MealTier | null>) => {
      state.filters.tier = action.payload;
      state.filteredRecipes = applyFilters(state.allRecipes, state.filters);
    },
    resetFilters: (state) => {
      state.filters = initialFilters;
      state.filteredRecipes = state.allRecipes;
    },

    // ── Selection & Mode ──
    selectRecipe: (state, action: PayloadAction<Recipe | null>) => {
      state.selectedRecipe = action.payload;
    },
    toggleAssemblyMode: (state) => {
      state.assemblyMode = !state.assemblyMode;
    },
    setAssemblyMode: (state, action: PayloadAction<boolean>) => {
      state.assemblyMode = action.payload;
    },

    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // ── FETCH RECIPES ──
    builder
      .addCase(fetchRecipes.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchRecipes.fulfilled, (state, action) => {
        state.isLoading = false;
        state.allRecipes = action.payload;
        state.filteredRecipes = applyFilters(action.payload, state.filters);
      })
      .addCase(fetchRecipes.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // ── MORPH RECIPE ──
    builder
      .addCase(morphRecipe.pending, (state) => {
        state.isMorphing = true;
      })
      .addCase(morphRecipe.fulfilled, (state, action) => {
        state.isMorphing = false;
        // Cache the morphed recipe
        const existingIdx = state.morphedRecipes.findIndex(
          (m) => m.originalRecipeId === action.payload.originalRecipeId &&
                 m.targetCountry === action.payload.targetCountry
        );
        if (existingIdx !== -1) {
          state.morphedRecipes[existingIdx] = action.payload;
        } else {
          state.morphedRecipes.push(action.payload);
        }
        // Auto-select the morphed recipe for display
        state.selectedRecipe = action.payload.adaptedRecipe;
      })
      .addCase(morphRecipe.rejected, (state, action) => {
        state.isMorphing = false;
        state.error = action.payload as string;
      });

    // ── FETCH BASIC MEALS (for rebalancing suggestions) ──
    builder
      .addCase(fetchBasicMeals.fulfilled, (state, action) => {
        // Merge basic meals into allRecipes if not already present
        action.payload.forEach((meal: Recipe) => {
          const exists = state.allRecipes.some((r) => r.id === meal.id);
          if (!exists) {
            state.allRecipes.push(meal);
          }
        });
        state.filteredRecipes = applyFilters(state.allRecipes, state.filters);
      });
  },
});

export const {
  setCuisine, setMoodTag, setMaxCost, setPantryOnly, setTier, resetFilters,
  selectRecipe, toggleAssemblyMode, setAssemblyMode, clearError
} = recipesSlice.actions;
export default recipesSlice.reducer;
