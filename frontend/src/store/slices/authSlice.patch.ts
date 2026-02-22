// ═══════════════════════════════════════════════════════════════════════════════
// PATCH for backend/src/store/slices/authSlice.ts
//
// 1. Add `onboardingComplete: boolean` to the AuthState interface
// 2. Add it to initialState as `false`
// 3. Add the reducer below into the `reducers` object
// 4. Export it alongside `login` / `register` / `logout`
// ═══════════════════════════════════════════════════════════════════════════════

// ── Add to AuthState interface ───────────────────────────────────────────────
//
// interface AuthState {
//   ...existing fields...
//   onboardingComplete: boolean;   // ← ADD THIS
// }

// ── Add to initialState ──────────────────────────────────────────────────────
//
// const initialState: AuthState = {
//   ...existing fields...
//   onboardingComplete: false,     // ← ADD THIS
// };

// ── Add to reducers object inside createSlice ────────────────────────────────
//
// reducers: {
//   ...existing reducers (logout, etc.)...
//
//   setOnboardingComplete: (state, action: PayloadAction<boolean>) => {
//     state.onboardingComplete = action.payload;
//   },
// }

// ── Add to the named exports at the bottom ───────────────────────────────────
//
// export const { logout, setOnboardingComplete } = authSlice.actions;
//                        ^^^^^^^^^^^^^^^^^^^^^^^ ADD THIS

// ═══════════════════════════════════════════════════════════════════════════════
// App.tsx routing gate — add this check inside AppContent (or equivalent):
//
//   const onboardingComplete = useSelector(
//     (state: RootState) => state.auth.onboardingComplete
//   );
//
//   // After the auth check, before rendering the tab navigator:
//   if (isAuthenticated && !onboardingComplete) {
//     return <OnboardingScreen navigation={navigation} />;
//   }
// ═══════════════════════════════════════════════════════════════════════════════
