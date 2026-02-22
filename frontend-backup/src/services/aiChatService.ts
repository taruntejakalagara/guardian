import api from './apiClient';
import { API_BASE_URL } from '../constants/config';

// ─── TYPES ───────────────────────────────────────────────────────────────────
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  id: string;
  timestamp: number;
}

export interface ProactiveAlert {
  type: 'budget' | 'pantry' | 'health' | 'mood';
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
}

// ─── STREAMING CHAT ─────────────────────────────────────────────────────────
// The old implementation used raw `fetch` with a manually-attached token.
// That bypassed the Axios response interceptor, so if the JWT expired mid-
// session the stream would fail silently with no auto-refresh.
//
// New approach:
//   1. Fire the POST through the Axios instance (`api`).  The request
//      interceptor attaches the current Bearer token; if it's already expired
//      the response interceptor's 401 handler refreshes it and retries — all
//      before we touch the stream.
//   2. Ask Axios to hand us the raw response body as a ReadableStream
//      (`responseType: 'stream'`).  From there we consume it with the same
//      chunk-parsing logic as before.
//
// This means the SSE consumer code is unchanged; only the transport layer is
// different.
export async function streamAIChat(
  messages: { role: 'user' | 'assistant'; content: string }[],
  onToken: (text: string) => void,
  onDone: () => void,
  onError: (err: string) => void
): Promise<void> {
  try {
    // Phase 1 — authenticated POST via Axios interceptor.
    // responseType: 'stream' tells Axios to leave response.data as the raw
    // ReadableStream instead of trying to parse it as JSON.
    const response = await api.post('/ai/chat', { messages }, {
      responseType: 'stream',
      // SSE can legitimately take a long time — disable the default timeout
      // for this endpoint only.
      timeout: 0,
    });

    // Phase 2 — consume the SSE stream.
    // `response.data` is a ReadableStream (web) or a Node-style stream
    // depending on the runtime.  In React Native / browser it's a
    // ReadableStream, which is what we need.
    const reader: ReadableStreamDefaultReader<Uint8Array> = response.data.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        onDone();
        return;
      }

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const data = line.slice(6).trim();

        if (data === '[DONE]') {
          onDone();
          return;
        }

        try {
          const event = JSON.parse(data);
          if (event.text) {
            onToken(event.text);
          }
        } catch {
          // malformed SSE fragment — skip
        }
      }
    }
  } catch (err: any) {
    // SESSION_EXPIRED is thrown by the interceptor when even the refresh fails.
    // Any other error is a network / server issue.
    if (err.message === 'SESSION_EXPIRED') {
      onError('Session expired. Please log in again.');
    } else {
      onError(err.message || 'Connection failed. Check your network.');
    }
  }
}

// ─── PROACTIVE ALERTS ────────────────────────────────────────────────────────
// Also migrated from raw fetch to Axios for the same interceptor coverage.
export async function fetchProactiveAlerts(): Promise<ProactiveAlert[]> {
  try {
    const response = await api.get<{ alerts: ProactiveAlert[] }>('/ai/alerts');
    return response.data.alerts || [];
  } catch {
    return [];
  }
}
