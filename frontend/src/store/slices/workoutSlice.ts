import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { workoutService, fitnessService, achievementsService } from '../../services/workoutService';

export interface WorkoutState {
  exercises: any[];
  templates: any[];
  todaysWorkout: any | null;
  activeSession: any | null;
  sessionHistory: any[];
  activePlan: any | null;
  fitnessStats: any | null;
  personalRecords: any[];
  bodyMetrics: any[];
  goals: any[];
  weeklySummary: any | null;
  achievements: any[];
  achievementsSummary: any | null;
  userStats: any | null;
  challenges: any[];
  isLoading: boolean;
  error: string | null;
}

// ─── ASYNC THUNKS ────────────────────────────────────────────────────────────
export const fetchExercises = createAsyncThunk('workout/fetchExercises',
  async (filters?: any, { rejectWithValue }: any) => {
    try { return await workoutService.getExercises(filters); }
    catch (e: any) { return rejectWithValue(e.message); }
  }
);

export const fetchTemplates = createAsyncThunk('workout/fetchTemplates',
  async (_, { rejectWithValue }) => {
    try { return await workoutService.getTemplates(); }
    catch (e: any) { return rejectWithValue(e.message); }
  }
);

export const fetchTodaysWorkout = createAsyncThunk('workout/fetchToday',
  async (_, { rejectWithValue }) => {
    try { return await workoutService.getTodaysWorkout(); }
    catch (e: any) { return rejectWithValue(e.message); }
  }
);

export const startWorkoutSession = createAsyncThunk('workout/startSession',
  async ({ templateId, moodBefore }: { templateId: string; moodBefore?: string }, { rejectWithValue }) => {
    try { return await workoutService.startSession(templateId, moodBefore); }
    catch (e: any) { return rejectWithValue(e.message); }
  }
);

export const completeWorkoutSession = createAsyncThunk('workout/completeSession',
  async ({ sessionId, data }: { sessionId: string; data: any }, { rejectWithValue }) => {
    try { return await workoutService.completeSession(sessionId, data); }
    catch (e: any) { return rejectWithValue(e.message); }
  }
);

export const fetchSessionHistory = createAsyncThunk('workout/fetchHistory',
  async (_, { rejectWithValue }) => {
    try { return await workoutService.getSessionHistory(); }
    catch (e: any) { return rejectWithValue(e.message); }
  }
);

export const fetchFitnessStats = createAsyncThunk('workout/fetchFitnessStats',
  async (_, { rejectWithValue }) => {
    try { return await fitnessService.getFitnessStats(); }
    catch (e: any) { return rejectWithValue(e.message); }
  }
);

export const fetchPersonalRecords = createAsyncThunk('workout/fetchPRs',
  async (_, { rejectWithValue }) => {
    try { return await fitnessService.getPersonalRecords(); }
    catch (e: any) { return rejectWithValue(e.message); }
  }
);

export const fetchWeeklySummary = createAsyncThunk('workout/fetchWeeklySummary',
  async (_, { rejectWithValue }) => {
    try { return await fitnessService.getWeeklySummary(); }
    catch (e: any) { return rejectWithValue(e.message); }
  }
);

export const fetchAchievements = createAsyncThunk('workout/fetchAchievements',
  async (_, { rejectWithValue }) => {
    try { return await achievementsService.getAchievements(); }
    catch (e: any) { return rejectWithValue(e.message); }
  }
);

export const checkAchievements = createAsyncThunk('workout/checkAchievements',
  async (_, { rejectWithValue }) => {
    try { return await achievementsService.checkAchievements(); }
    catch (e: any) { return rejectWithValue(e.message); }
  }
);

export const fetchUserStats = createAsyncThunk('workout/fetchUserStats',
  async (_, { rejectWithValue }) => {
    try { return await achievementsService.getUserStats(); }
    catch (e: any) { return rejectWithValue(e.message); }
  }
);

export const fetchGoals = createAsyncThunk('workout/fetchGoals',
  async (_, { rejectWithValue }) => {
    try { return await fitnessService.getGoals(); }
    catch (e: any) { return rejectWithValue(e.message); }
  }
);

const initialState: WorkoutState = {
  exercises: [],
  templates: [],
  todaysWorkout: null,
  activeSession: null,
  sessionHistory: [],
  activePlan: null,
  fitnessStats: null,
  personalRecords: [],
  bodyMetrics: [],
  goals: [],
  weeklySummary: null,
  achievements: [],
  achievementsSummary: null,
  userStats: null,
  challenges: [],
  isLoading: false,
  error: null,
};

const workoutSlice = createSlice({
  name: 'workout',
  initialState,
  reducers: {
    setActiveSession: (state, action) => { state.activeSession = action.payload; },
    clearActiveSession: (state) => { state.activeSession = null; },
    clearWorkoutError: (state) => { state.error = null; },
  },
  extraReducers: (builder) => {
    // Helper for loading states
    const pending = (state: WorkoutState) => { state.isLoading = true; state.error = null; };
    const rejected = (state: WorkoutState, action: any) => { state.isLoading = false; state.error = action.payload; };

    builder
      .addCase(fetchExercises.pending, pending)
      .addCase(fetchExercises.fulfilled, (state, action) => { state.isLoading = false; state.exercises = action.payload.exercises; })
      .addCase(fetchExercises.rejected, rejected)

      .addCase(fetchTemplates.pending, pending)
      .addCase(fetchTemplates.fulfilled, (state, action) => { state.isLoading = false; state.templates = action.payload.templates; })
      .addCase(fetchTemplates.rejected, rejected)

      .addCase(fetchTodaysWorkout.fulfilled, (state, action) => {
        state.todaysWorkout = action.payload.today;
        if (action.payload.active_session) state.activeSession = action.payload.active_session;
      })

      .addCase(startWorkoutSession.fulfilled, (state, action) => { state.activeSession = action.payload; })

      .addCase(completeWorkoutSession.fulfilled, (state, action) => {
        state.activeSession = null;
        state.sessionHistory = [action.payload.session, ...state.sessionHistory];
      })

      .addCase(fetchSessionHistory.fulfilled, (state, action) => { state.sessionHistory = action.payload.sessions; })

      .addCase(fetchFitnessStats.fulfilled, (state, action) => { state.fitnessStats = action.payload; })
      .addCase(fetchPersonalRecords.fulfilled, (state, action) => { state.personalRecords = action.payload.personal_records; })
      .addCase(fetchWeeklySummary.fulfilled, (state, action) => { state.weeklySummary = action.payload; })
      .addCase(fetchGoals.fulfilled, (state, action) => { state.goals = action.payload.goals; })

      .addCase(fetchAchievements.fulfilled, (state, action) => {
        state.achievements = action.payload.achievements;
        state.achievementsSummary = action.payload.summary;
      })
      .addCase(fetchUserStats.fulfilled, (state, action) => { state.userStats = action.payload; })
      .addCase(checkAchievements.fulfilled, (_state, _action) => { /* trigger refetch */ });
  },
});

export const { setActiveSession, clearActiveSession, clearWorkoutError } = workoutSlice.actions;
export default workoutSlice.reducer;
