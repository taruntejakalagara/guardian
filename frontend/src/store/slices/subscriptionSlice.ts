import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { subscriptionService } from '../../services/subscriptionService';

export interface SubscriptionState {
  tier: string | null;
  status: string;
  trialDaysRemaining: number;
  limits: Record<string, any> | null;
  usage: Record<string, number> | null;
  plans: Record<string, any> | null;
  isLoading: boolean;
  error: string | null;
}

export const fetchSubscriptionStatus = createAsyncThunk(
  'subscription/fetchStatus',
  async (_, { rejectWithValue }) => {
    try {
      return await subscriptionService.getStatus();
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const startTrial = createAsyncThunk(
  'subscription/startTrial',
  async (_, { rejectWithValue }) => {
    try {
      return await subscriptionService.startTrial();
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const simulatePurchase = createAsyncThunk(
  'subscription/simulate',
  async (tier: 'basic' | 'pro', { rejectWithValue }) => {
    try {
      return await subscriptionService.simulatePurchase(tier);
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

const initialState: SubscriptionState = {
  tier: null,
  status: 'none',
  trialDaysRemaining: 0,
  limits: null,
  usage: null,
  plans: null,
  isLoading: false,
  error: null,
};

const subscriptionSlice = createSlice({
  name: 'subscription',
  initialState,
  reducers: {
    clearSubscriptionError: (state) => { state.error = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSubscriptionStatus.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchSubscriptionStatus.fulfilled, (state, action) => {
        state.isLoading = false;
        state.tier = action.payload.tier;
        state.status = action.payload.status;
        state.trialDaysRemaining = action.payload.trial_days_remaining || 0;
        state.limits = action.payload.limits;
        state.usage = action.payload.usage;
        state.plans = action.payload.plans;
      })
      .addCase(fetchSubscriptionStatus.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(startTrial.fulfilled, (state, action) => {
        state.tier = 'trial';
        state.status = 'trialing';
        state.trialDaysRemaining = action.payload.trial_days;
      })
      .addCase(simulatePurchase.fulfilled, (state, action) => {
        state.tier = action.payload.tier;
        state.status = 'active';
      });
  },
});

export const { clearSubscriptionError } = subscriptionSlice.actions;
export default subscriptionSlice.reducer;
