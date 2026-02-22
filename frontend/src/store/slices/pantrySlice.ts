import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { pantryService } from '../../services/pantryService';

// ─── TYPES ───────────────────────────────────────────────────────────────────
export interface PantryItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;               // "g", "ml", "pcs", "cups", "lbs"
  category: string;           // "Protein", "Vegetable", "Grain", "Dairy", "Spice", "Other"
  expirationDate: string | null; // ISO date string
  storageLocation: string;    // "Fridge", "Freezer", "Pantry", "Counter"
  pricePerUnit: number;
  addedAt: string;
}

export interface PantryState {
  items: PantryItem[];
  isLoading: boolean;
  error: string | null;
  // Filter state
  selectedCategory: string | null; // null = show all
  searchQuery: string;
  // Expiring soon (within 3 days)
  expiringSoonCount: number;
}

// ─── ASYNC THUNKS ────────────────────────────────────────────────────────────
export const fetchPantry = createAsyncThunk(
  'pantry/fetch',
  async (_: void, { rejectWithValue }) => {
    try {
      return await pantryService.getPantry();
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch pantry');
    }
  }
);

export const addPantryItem = createAsyncThunk(
  'pantry/add',
  async (
    { item }: { item: Omit<PantryItem, 'id' | 'addedAt'> },
    { rejectWithValue }
  ) => {
    try {
      return await pantryService.addItem(item);
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to add item');
    }
  }
);

export const updatePantryItem = createAsyncThunk(
  'pantry/update',
  async (
    { itemId, updates }: { itemId: string; updates: Partial<PantryItem> },
    { rejectWithValue }
  ) => {
    try {
      return await pantryService.updateItem(itemId, updates);
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update item');
    }
  }
);

export const removePantryItem = createAsyncThunk(
  'pantry/remove',
  async({ itemId }: { itemId: string }, { rejectWithValue }) => {
    try {
      await pantryService.removeItem(itemId);
      return itemId;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to remove item');
    }
  }
);

// ─── HELPER: Count items expiring within N days ─────────────────────────────
function countExpiringSoon(items: PantryItem[], withinDays: number = 3): number {
  const now = new Date();
  const threshold = new Date(now.getTime() + withinDays * 24 * 60 * 60 * 1000);

  return items.filter((item) => {
    if (!item.expirationDate) return false;
    const expDate = new Date(item.expirationDate);
    return expDate >= now && expDate <= threshold;
  }).length;
}

// ─── SLICE ───────────────────────────────────────────────────────────────────
const initialState: PantryState = {
  items: [],
  isLoading: false,
  error: null,
  selectedCategory: null,
  searchQuery: '',
  expiringSoonCount: 0,
};

const pantrySlice = createSlice({
  name: 'pantry',
  initialState,
  reducers: {
    setSelectedCategory: (state, action: PayloadAction<string | null>) => {
      state.selectedCategory = action.payload;
    },
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // ── FETCH ──
    builder
      .addCase(fetchPantry.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchPantry.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload;
        state.expiringSoonCount = countExpiringSoon(action.payload);
      })
      .addCase(fetchPantry.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // ── ADD ──
    builder
      .addCase(addPantryItem.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(addPantryItem.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items.push(action.payload);
        state.expiringSoonCount = countExpiringSoon(state.items);
      })
      .addCase(addPantryItem.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // ── UPDATE ──
    builder
      .addCase(updatePantryItem.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(updatePantryItem.fulfilled, (state, action) => {
        state.isLoading = false;
        const idx = state.items.findIndex((item) => item.id === action.payload.id);
        if (idx !== -1) {
          state.items[idx] = action.payload;
        }
        state.expiringSoonCount = countExpiringSoon(state.items);
      })
      .addCase(updatePantryItem.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // ── REMOVE ──
    builder
      .addCase(removePantryItem.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(removePantryItem.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = state.items.filter((item) => item.id !== action.payload);
        state.expiringSoonCount = countExpiringSoon(state.items);
      })
      .addCase(removePantryItem.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { setSelectedCategory, setSearchQuery, clearError } = pantrySlice.actions;
export default pantrySlice.reducer;
