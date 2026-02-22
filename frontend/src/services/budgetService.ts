import api from './apiClient';
import { Transaction, RebalanceFlag, MealTier } from '../store/slices/budgetSlice';

// ─── TYPES ───────────────────────────────────────────────────────────────────
interface BudgetStatusResponse {
  foodAllocated: number;
  foodSpent: number;
  currentMonth: string;
  transactions: Transaction[];
}

interface TransactionInput {
  mealId: string;
  mealName: string;
  amount: number;
  tier: MealTier;
}

interface RebalanceResponse {
  flags: RebalanceFlag[];
  estimatedSavings: number;
  savingsNeeded: number;
}

// ─── BUDGET SERVICE ──────────────────────────────────────────────────────────
export const budgetService = {
  async getBudgetStatus(): Promise<BudgetStatusResponse> {
    const response = await api.get<BudgetStatusResponse>('/budget/status');
    return response.data;
  },

  async logTransaction(input: TransactionInput): Promise<Transaction> {
    const response = await api.post<Transaction>('/budget/transactions', input);
    return response.data;
  },

  async rebalanceBudget(premiumMealCost: number): Promise<RebalanceResponse> {
    const response = await api.post<RebalanceResponse>('/budget/rebalance', { premiumMealCost });
    return response.data;
  },

  async setMonthlyTarget(target: number): Promise<void> {
    await api.put('/budget/target', { target });
  },
};
