import api from './apiClient';
import { PantryItem } from '../store/slices/pantrySlice';

// ─── PANTRY SERVICE ──────────────────────────────────────────────────────────
export const pantryService = {
  async getPantry(): Promise<PantryItem[]> {
    const response = await api.get<PantryItem[]>('/pantry');
    return response.data;
  },

  async addItem(item: Omit<PantryItem, 'id' | 'addedAt'>): Promise<PantryItem> {
    const response = await api.post<PantryItem>('/pantry', item);
    return response.data;
  },

  async updateItem(itemId: string, updates: Partial<PantryItem>): Promise<PantryItem> {
    const response = await api.put<PantryItem>(`/pantry/${itemId}`, updates);
    return response.data;
  },

  async removeItem(itemId: string): Promise<void> {
    await api.delete(`/pantry/${itemId}`);
  },
};
