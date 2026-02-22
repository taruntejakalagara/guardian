import { createSlice, PayloadAction, createAsyncThunk } from '@reduxjs/toolkit';
import { streamAIChat, fetchProactiveAlerts, ChatMessage, ProactiveAlert } from '../../services/aiChatService';
import { RootState } from '../store';

// ─── STATE ───────────────────────────────────────────────────────────────────
export interface AIChatState {
  messages: ChatMessage[];
  isStreaming: boolean;
  streamingText: string;
  error: string | null;
  alerts: ProactiveAlert[];
  alertsLoading: boolean;
  isChatOpen: boolean;
}

const initialState: AIChatState = {
  messages: [
    {
      id: 'welcome',
      role: 'assistant',
      content: "👋 Hey! I'm your Health & Budget Guardian. I can help you with meal planning, budget tips, pantry restocks, and anything health-related. What's on your mind?",
      timestamp: Date.now(),
    },
  ],
  isStreaming: false,
  streamingText: '',
  error: null,
  alerts: [],
  alertsLoading: false,
  isChatOpen: false,
};

// ─── THUNKS ──────────────────────────────────────────────────────────────────

// Send a user message and stream the AI reply.
// The token is no longer passed explicitly — the Axios interceptor in
// apiClient.ts reads it from SecureStore and attaches it automatically.
// If the token is expired, the interceptor refreshes it before the request
// leaves.  If the refresh also fails, streamAIChat surfaces SESSION_EXPIRED.
export const sendMessage = createAsyncThunk(
  'aiChat/sendMessage',
  async (userText: string, { getState, dispatch, rejectWithValue }) => {
    const state = getState() as RootState;

    // Guard: we still need *some* session to exist.  The interceptor will
    // handle the actual token, but if there's no refresh token either we
    // can fail fast here before opening a stream.
    const storedRefresh = state.auth.refreshToken;
    if (!storedRefresh) return rejectWithValue('Not authenticated');

    // Append the user's message to local history immediately for instant UI
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: userText,
      timestamp: Date.now(),
    };
    dispatch(aiChatSlice.actions.appendMessage(userMsg));
    dispatch(aiChatSlice.actions.startStreaming());

    // Build the full conversation for the API (strip local ids/timestamps)
    const allMessages = [...state.aiChat.messages, userMsg].map(m => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));

    // streamAIChat now takes only (messages, onToken, onDone, onError).
    // No token argument.
    return new Promise<void>((resolve) => {
      streamAIChat(
        allMessages,
        // onToken
        (text) => {
          dispatch(aiChatSlice.actions.appendStreamingText(text));
        },
        // onDone
        () => {
          dispatch(aiChatSlice.actions.finishStreaming());
          resolve();
        },
        // onError
        (err) => {
          dispatch(aiChatSlice.actions.setChatError(err));
          dispatch(aiChatSlice.actions.finishStreaming());
          resolve();
        }
      );
    });
  }
);

// Fetch proactive alerts (called on app foreground).
// Also no longer needs an explicit token — Axios handles it.
export const loadProactiveAlerts = createAsyncThunk(
  'aiChat/loadAlerts',
  async () => {
    return await fetchProactiveAlerts();
  }
);

// ─── SLICE ───────────────────────────────────────────────────────────────────
const aiChatSlice = createSlice({
  name: 'aiChat',
  initialState,
  reducers: {
    openChat: (state) => { state.isChatOpen = true; },
    closeChat: (state) => { state.isChatOpen = false; },

    appendMessage: (state, action: PayloadAction<ChatMessage>) => {
      state.messages.push(action.payload);
    },

    startStreaming: (state) => {
      state.isStreaming = true;
      state.streamingText = '';
      state.error = null;
    },
    appendStreamingText: (state, action: PayloadAction<string>) => {
      state.streamingText += action.payload;
    },
    finishStreaming: (state) => {
      if (state.streamingText.length > 0) {
        state.messages.push({
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: state.streamingText,
          timestamp: Date.now(),
        });
      }
      state.isStreaming = false;
      state.streamingText = '';
    },
    setChatError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
    },
    clearChatError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadProactiveAlerts.pending, (state) => {
        state.alertsLoading = true;
      })
      .addCase(loadProactiveAlerts.fulfilled, (state, action) => {
        state.alertsLoading = false;
        state.alerts = action.payload;
      })
      .addCase(loadProactiveAlerts.rejected, (state) => {
        state.alertsLoading = false;
      });
  },
});

export const {
  openChat, closeChat,
  appendMessage,
  startStreaming, appendStreamingText, finishStreaming,
  setChatError, clearChatError,
} = aiChatSlice.actions;

export default aiChatSlice.reducer;
