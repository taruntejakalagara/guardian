import api from './apiClient';

export const subscriptionService = {
  async getStatus() {
    const res = await api.get('/subscriptions/status');
    return res.data;
  },

  async startTrial() {
    const res = await api.post('/subscriptions/trial');
    return res.data;
  },

  async getUsageHistory(days: number = 7) {
    const res = await api.get(`/subscriptions/usage?days=${days}`);
    return res.data;
  },

  async simulatePurchase(tier: 'basic' | 'pro') {
    const res = await api.post('/subscriptions/simulate', { tier });
    return res.data;
  },
};
