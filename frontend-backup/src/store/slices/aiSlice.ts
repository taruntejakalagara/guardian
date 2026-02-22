import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { aiService, AISuggestion } from '../../services/aiService';

// ─── TYPES ───────────────────────────────────────────────────────────────────
export interface AIState {
  suggestion: AISuggestion | null;
  isLoading: boolean;
  error: string | null;
  lastFetchedAt: string | null;
}

// ─── THUNK ───────────────────────────────────────────────────────────────────
export const fetchAISuggestion = createAsyncThunk(
  'ai/fetchSuggestion',
  async (_: void, { rejectWithValue }) => {
    try {
      return await aiService.getSuggestion();
    } catch (error: any) {
      return rejectWithValue(error.message || 'AI suggestion failed');
    }
  }
);

// ─── SLICE ───────────────────────────────────────────────────────────────────
const initialState: AIState = {
  suggestion: null,
  isLoading: false,
  error: null,
  lastFetchedAt: null,
};

const aiSlice = createSlice({
  name: 'ai',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAISuggestion.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAISuggestion.fulfilled, (state, action) => {
        state.isLoading = false;
        state.suggestion = action.payload;
        state.lastFetchedAt = new Date().toISOString();
      })
      .addCase(fetchAISuggestion.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError } = aiSlice.actions;
export default aiSlice.reducer;
