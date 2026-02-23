import api from './apiClient';

export const workoutService = {
  async getExercises(filters?: { muscle_group?: string; equipment?: string; difficulty?: string; search?: string }) {
    const params = new URLSearchParams();
    if (filters?.muscle_group) params.append('muscle_group', filters.muscle_group);
    if (filters?.equipment) params.append('equipment', filters.equipment);
    if (filters?.difficulty) params.append('difficulty', filters.difficulty);
    if (filters?.search) params.append('search', filters.search);
    const res = await api.get(`/workouts/exercises?${params}`);
    return res.data;
  },

  async getTemplates() {
    const res = await api.get('/workouts/templates');
    return res.data;
  },

  async getTemplate(templateId: string) {
    const res = await api.get(`/workouts/templates/${templateId}`);
    return res.data;
  },

  async getTodaysWorkout() {
    const res = await api.get('/workouts/today');
    return res.data;
  },

  async getActivePlan() {
    const res = await api.get('/workouts/plans/active');
    return res.data;
  },

  async createPlan(plan: { name: string; plan_type: string; days_per_week: number; schedule: any[] }) {
    const res = await api.post('/workouts/plans', plan);
    return res.data;
  },

  async startSession(templateId: string, moodBefore?: string) {
    const res = await api.post('/workouts/sessions/start', { template_id: templateId, mood_before: moodBefore });
    return res.data;
  },

  async updateSets(sessionId: string, exerciseIdx: number, sets: any[]) {
    const res = await api.put(`/workouts/sessions/${sessionId}/exercises/${exerciseIdx}/sets`, { sets });
    return res.data;
  },

  async completeExercise(sessionId: string, exerciseIdx: number) {
    const res = await api.put(`/workouts/sessions/${sessionId}/exercises/${exerciseIdx}/complete`);
    return res.data;
  },

  async completeSession(sessionId: string, data: { mood_after?: string; rating?: number; notes?: string }) {
    const res = await api.put(`/workouts/sessions/${sessionId}/complete`, data);
    return res.data;
  },

  async getSessionHistory(limit: number = 20, offset: number = 0) {
    const res = await api.get(`/workouts/sessions/history?limit=${limit}&offset=${offset}`);
    return res.data;
  },
};

export const fitnessService = {
  async logBodyMetrics(metrics: any) {
    const res = await api.post('/fitness/body-metrics', metrics);
    return res.data;
  },

  async getBodyMetricsHistory(period: string = '30d') {
    const res = await api.get(`/fitness/body-metrics/history?period=${period}`);
    return res.data;
  },

  async getPersonalRecords() {
    const res = await api.get('/fitness/personal-records');
    return res.data;
  },

  async getFitnessStats() {
    const res = await api.get('/fitness/stats');
    return res.data;
  },

  async getGoals(status: string = 'active') {
    const res = await api.get(`/fitness/goals?status=${status}`);
    return res.data;
  },

  async createGoal(goal: any) {
    const res = await api.post('/fitness/goals', goal);
    return res.data;
  },

  async updateGoal(goalId: string, updates: any) {
    const res = await api.put(`/fitness/goals/${goalId}`, updates);
    return res.data;
  },

  async getWeeklySummary() {
    const res = await api.get('/fitness/weekly-summary');
    return res.data;
  },
};

export const achievementsService = {
  async getAchievements() {
    const res = await api.get('/achievements');
    return res.data;
  },

  async checkAchievements() {
    const res = await api.post('/achievements/check');
    return res.data;
  },

  async getChallenges() {
    const res = await api.get('/achievements/challenges');
    return res.data;
  },

  async getUserStats() {
    const res = await api.get('/achievements/stats');
    return res.data;
  },
};

export const recipeExtendedService = {
  async importYoutubeRecipe(youtubeUrl: string) {
    const res = await api.post('/recipes/youtube-import', { youtube_url: youtubeUrl });
    return res.data;
  },

  async morphRecipe(recipeId: string, targetCuisine: string) {
    const res = await api.post('/recipes/morph', { recipe_id: recipeId, target_cuisine: targetCuisine });
    return res.data;
  },

  async getSupportedCuisines() {
    const res = await api.get('/recipes/morph/cuisines');
    return res.data;
  },

  async recognizeFood(imageBase64: string, mimeType: string = 'image/jpeg') {
    const res = await api.post('/recipes/recognize', { image_base64: imageBase64, mime_type: mimeType });
    return res.data;
  },
};
