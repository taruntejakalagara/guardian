import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import budgetReducer from './slices/budgetSlice';
import pantryReducer from './slices/pantrySlice';
import recipesReducer from './slices/recipesSlice';
import biometricsReducer from './slices/biometricsSlice';
import aiReducer from './slices/aiSlice';
import aiChatReducer from './slices/aiChatSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    budget: budgetReducer,
    pantry: pantryReducer,
    recipes: recipesReducer,
    biometrics: biometricsReducer,
    ai: aiReducer,
    aiChat: aiChatReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
