import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { budgetService } from '../../services/budgetService';
import { differenceInDays, endOfMonth } from '../../utils/dateUtils';

// ─── TYPES ───────────────────────────────────────────────────────────────────
export type MealTier = 'basic' | 'standard' | 'premium';

export interface Transaction {
  id: string;
  mealId: string;
  mealName: string;
  amount: number;
  tier: MealTier;
  date: string;
  isLogged: boolean;
}

export interface RebalanceFlag {
  mealSlot: number;
  recipeId: string;          // ← now always populated by the backend
  recipeName: string;        // ← now always populated by the backend
  estimatedCost: number;     // ← actual recipe cost from DB, not a local guess
  proteinG: number;
  calories: number;
}

export interface BudgetState {
  monthlyTarget: number;
  foodAllocated: number;
  foodSpent: number;
  currentMonth: string;
  transactions: Transaction[];

  remainingBudget: number;
  dailyAllowance: number;
  daysLeftInMonth: number;

  rebalanceFlags: RebalanceFlag[];
  adjustmentRequired: boolean;
  lastRebalancedAt: string | null;

  isLoading: boolean;
  error: string | null;
}

// ─── ASYNC THUNKS ────────────────────────────────────────────────────────────
export const fetchBudgetStatus = createAsyncThunk(
  'budget/fetchStatus',
  async (_: void, { rejectWithValue }) => {
    try {
      return await budgetService.getBudgetStatus();
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch budget');
    }
  }
);

export const logTransaction = createAsyncThunk(
  'budget/logTransaction',
  async (
    { mealId, mealName, amount, tier }: {
      mealId: string;
      mealName: string;
      amount: number;
      tier: MealTier;
    },
    { rejectWithValue, dispatch }
  ) => {
    try {
      const tx = await budgetService.logTransaction({ mealId, mealName, amount, tier });

      // After a successful log, if the meal was premium the backend is the only
      // place that knows whether the 1.5× threshold was breached.  Fire the
      // rebalance call unconditionally for premium tiers; the backend returns
      // adjustmentRequired: false when no action is needed, so it's a cheap no-op.
      if (tier === 'premium') {
        dispatch(triggerRebalance({ premiumMealCost: amount }));
      }

      return tx;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to log transaction');
    }
  }
);

export const triggerRebalance = createAsyncThunk(
  'budget/triggerRebalance',
  async (
    { premiumMealCost }: { premiumMealCost: number },
    { rejectWithValue }
  ) => {
    try {
      return await budgetService.rebalanceBudget(premiumMealCost);
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to rebalance');
    }
  }
);

// ─── HELPER: Compute daily allowance ────────────────────────────────────────
function computeDailyAllowance(foodAllocated: number, foodSpent: number, currentMonth: string): {
  dailyAllowance: number;
  daysLeftInMonth: number;
  remainingBudget: number;
} {
  const now = new Date();
  const [year, month] = currentMonth.split('-').map(Number);
  const monthEnd = endOfMonth(new Date(year, month - 1, 1));
  const daysLeft = Math.max(differenceInDays(monthEnd, now), 1);
  const remaining = foodAllocated - foodSpent;
  const dailyAllowance = remaining / daysLeft;

  return {
    dailyAllowance: Math.max(dailyAllowance, 0),
    daysLeftInMonth: daysLeft,
    remainingBudget: Math.max(remaining, 0),
  };
}

// ─── SLICE ───────────────────────────────────────────────────────────────────
const now = new Date();
const initialMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

const initialState: BudgetState = {
  monthlyTarget: 400,
  foodAllocated: 400,
  foodSpent: 0,
  currentMonth: initialMonth,
  transactions: [],
  remainingBudget: 400,
  dailyAllowance: 400 / 30,
  daysLeftInMonth: 30,
  rebalanceFlags: [],
  adjustmentRequired: false,
  lastRebalancedAt: null,
  isLoading: false,
  error: null,
};

const budgetSlice = createSlice({
  name: 'budget',
  initialState,
  reducers: {
    setMonthlyTarget: (state, action: PayloadAction<number>) => {
      state.monthlyTarget = action.payload;
      state.foodAllocated = action.payload;
      const computed = computeDailyAllowance(state.foodAllocated, state.foodSpent, state.currentMonth);
      state.dailyAllowance = computed.dailyAllowance;
      state.remainingBudget = computed.remainingBudget;
      state.daysLeftInMonth = computed.daysLeftInMonth;
    },
    clearRebalanceFlags: (state) => {
      state.rebalanceFlags = [];
      state.adjustmentRequired = false;
    },
    resetMonth: (state) => {
      state.foodSpent = 0;
      state.transactions = [];
      state.rebalanceFlags = [];
      state.adjustmentRequired = false;
      const computed = computeDailyAllowance(state.foodAllocated, 0, state.currentMonth);
      state.dailyAllowance = computed.dailyAllowance;
      state.remainingBudget = computed.remainingBudget;
      state.daysLeftInMonth = computed.daysLeftInMonth;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // ── FETCH STATUS ──
    builder
      .addCase(fetchBudgetStatus.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchBudgetStatus.fulfilled, (state, action) => {
        state.isLoading = false;
        const data = action.payload;
        state.foodAllocated = data.foodAllocated;
        state.foodSpent = data.foodSpent;
        state.currentMonth = data.currentMonth;
        state.transactions = data.transactions || [];
        state.remainingBudget = data.remainingBudget;
        state.dailyAllowance = data.dailyAllowance;
        state.daysLeftInMonth = data.daysLeftInMonth;
      })
      .addCase(fetchBudgetStatus.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // ── LOG TRANSACTION ──
    // Pure consumer: just append the server-confirmed transaction and update
    // the running totals.  No rebalance decision is made here.
    builder
      .addCase(logTransaction.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(logTransaction.fulfilled, (state, action) => {
        state.isLoading = false;
        const tx = action.payload;

        state.transactions.unshift(tx);
        state.foodSpent += tx.amount;

        // Re-derive display values from the new totals
        const computed = computeDailyAllowance(state.foodAllocated, state.foodSpent, state.currentMonth);
        state.dailyAllowance = computed.dailyAllowance;
        state.remainingBudget = computed.remainingBudget;
        state.daysLeftInMonth = computed.daysLeftInMonth;
      })
      .addCase(logTransaction.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // ── TRIGGER REBALANCE ──
    // The backend already ran the 1.5× check.  If adjustmentRequired is false
    // we leave state untouched.  If true, we write the flags exactly as the
    // server returned them — complete with real recipe IDs and costs.
    builder
      .addCase(triggerRebalance.fulfilled, (state, action) => {
        const { budgetStatus, nextMeals } = action.payload;

        if (!budgetStatus.adjustmentRequired) return; // no-op: budget is on track

        state.rebalanceFlags = nextMeals;   // real flags with recipeId, recipeName, estimatedCost
        state.adjustmentRequired = true;
        state.lastRebalancedAt = new Date().toISOString();
      })
      .addCase(triggerRebalance.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const { setMonthlyTarget, clearRebalanceFlags, resetMonth, clearError } = budgetSlice.actions;
export default budgetSlice.reducer;
