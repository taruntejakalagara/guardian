import api from './apiClient';

export const storeService = {
  async getStores() {
    const res = await api.get('/stores');
    return res.data;
  },

  async getStoreProducts(storeId: string, filters?: { category?: string; search?: string; sort?: string }) {
    const params = new URLSearchParams();
    if (filters?.category) params.append('category', filters.category);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.sort) params.append('sort', filters.sort);
    const res = await api.get(`/stores/${storeId}/products?${params}`);
    return res.data;
  },

  async lookupBarcode(barcode: string) {
    const res = await api.get(`/stores/barcode/${barcode}`);
    return res.data;
  },

  async searchProducts(query: string) {
    const res = await api.get(`/stores/search?q=${encodeURIComponent(query)}`);
    return res.data;
  },

  async compareProducts(category: string) {
    const res = await api.get(`/stores/compare?category=${encodeURIComponent(category)}`);
    return res.data;
  },

  async getCategories() {
    const res = await api.get('/stores/categories');
    return res.data;
  },

  async addToPantryFromScan(productId: string, quantity: number, expirationDate?: string) {
    const res = await api.post('/stores/scan-to-pantry', {
      product_id: productId,
      quantity,
      expiration_date: expirationDate,
    });
    return res.data;
  },
};
