import { Request, Response } from 'express';
import config from '../config/env';
import pool from '../db/pool';
import { AppError } from '../middleware/errorHandler';

// ─── MODEL ───────────────────────────────────────────────────────────────────
const MODEL = 'claude-haiku-4-5-20251001'; // fast, cheap for real-time chat

// ─── TYPES ───────────────────────────────────────────────────────────────────
interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface UserContext {
  budget: {
    foodSpent: number;
    foodAllocated: number;
    remainingBudget: number;
    percentUsed: number;
  };
  pantry: { item: string; quantity: number; unit: string }[];
  recentRecipes: { name: string; cuisine: string; estimatedCost: number }[];
  mood: string | null;
  biometrics: { heartRate?: number; hrv?: number; sleepScore?: number; source: string } | null;
}

// ─── HELPER: pull live user context from DB ──────────────────────────────────
async function getUserContext(userId: string): Promise<UserContext> {
  // Budget
  const budgetRow = await pool.query(
    `SELECT COALESCE(SUM(amount),0)::float AS food_spent,
            COALESCE(MAX(monthly_target),500)::float AS food_allocated
     FROM budget_transactions
     WHERE user_id = $1 AND created_at >= date_trunc('month', NOW())`,
    [userId]
  );
  const foodSpent = budgetRow.rows[0]?.food_spent ?? 0;
  const foodAllocated = budgetRow.rows[0]?.food_allocated ?? 500;

  // Pantry
  const pantryRows = await pool.query(
    `SELECT item_name AS item, quantity, unit FROM pantry_items WHERE user_id = $1`,
    [userId]
  );

  // Recent recipes (last 5 the user viewed / selected)
  const recipeRows = await pool.query(
    `SELECT r.name, r.cuisine, r.estimated_cost
     FROM recipes r
     ORDER BY r.id DESC
     LIMIT 5`,
  );

  // Latest biometrics entry
  const bioRow = await pool.query(
    `SELECT heart_rate, hrv, sleep_score, source
     FROM biometrics_entries
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 1`,
    [userId]
  );

  // Mood — derive from latest biometrics or stored preference
  const moodRow = await pool.query(
    `SELECT mood FROM biometrics_entries WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );

  return {
    budget: {
      foodSpent,
      foodAllocated,
      remainingBudget: foodAllocated - foodSpent,
      percentUsed: foodAllocated > 0 ? Math.round((foodSpent / foodAllocated) * 100) : 0,
    },
    pantry: pantryRows.rows.map((r: any) => ({
      item: r.item,
      quantity: r.quantity,
      unit: r.unit,
    })),
    recentRecipes: recipeRows.rows.map((r: any) => ({
      name: r.name,
      cuisine: r.cuisine,
      estimatedCost: parseFloat(r.estimated_cost),
    })),
    mood: moodRow.rows[0]?.mood || null,
    biometrics: bioRow.rows[0]
      ? {
          heartRate: bioRow.rows[0].heart_rate,
          hrv: bioRow.rows[0].hrv,
          sleepScore: bioRow.rows[0].sleep_score,
          source: bioRow.rows[0].source,
        }
      : null,
  };
}

// ─── HELPER: build system prompt with context ───────────────────────────────
function buildSystemPrompt(ctx: UserContext): string {
  return `You are the Health & Budget Guardian AI — a personal health and spending coach embedded in the user's mobile app.

You have LIVE access to the user's current data. Use it to give specific, actionable advice. Be conversational, concise, and encouraging. Never be preachy.

═══ USER'S CURRENT STATE ═══

💰 BUDGET:
  - Monthly food allocation: $${ctx.budget.foodAllocated.toFixed(2)}
  - Spent so far this month: $${ctx.budget.foodSpent.toFixed(2)}
  - Remaining: $${ctx.budget.remainingBudget.toFixed(2)}
  - Budget used: ${ctx.budget.percentUsed}%
  ${ctx.budget.percentUsed >= 80 ? '⚠️ WARNING: Budget is running low!' : ''}
  ${ctx.budget.percentUsed >= 100 ? '🚨 CRITICAL: Budget exceeded!' : ''}

🥡 PANTRY (${ctx.pantry.length} items):
${ctx.pantry.length > 0
  ? ctx.pantry.map(p => `  - ${p.item}: ${p.quantity} ${p.unit}`).join('\n')
  : '  (empty — no items tracked)'}

🍽️ RECENT RECIPES:
${ctx.recentRecipes.length > 0
  ? ctx.recentRecipes.map(r => `  - ${r.name} (${r.cuisine}) — $${r.estimatedCost.toFixed(2)}`).join('\n')
  : '  (none yet)'}

😊 MOOD: ${ctx.mood || 'not set'}

📊 BIOMETRICS:
${ctx.biometrics
  ? `  - Heart Rate: ${ctx.biometrics.heartRate || '—'} bpm
  - HRV: ${ctx.biometrics.hrv || '—'} ms
  - Sleep Score: ${ctx.biometrics.sleepScore || '—'}
  - Source: ${ctx.biometrics.source}`
  : '  (no data synced yet)'}

═══ YOUR CAPABILITIES ═══
- Suggest recipes that fit the user's budget, mood, and pantry
- Flag budget warnings and suggest cheaper alternatives
- Recommend pantry restocks based on upcoming meal plans
- Interpret biometric data in plain language
- Answer any health or nutrition question

Keep replies under 150 words unless the user asks for detail. Use emojis sparingly but naturally.`;
}

// ─── POST /api/ai/chat — streaming multi-turn chat ──────────────────────────
export async function streamChat(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { messages }: { messages: ChatMessage[] } = req.body;

  if (!Array.isArray(messages) || messages.length === 0) {
    throw new AppError('messages array is required', 400);
  }

  if (!config.anthropicApiKey) {
    throw new AppError('ANTHROPIC_API_KEY is not configured', 500);
  }

  // Pull fresh context
  const ctx = await getUserContext(userId);
  const systemPrompt = buildSystemPrompt(ctx);

  // Call Anthropic with streaming
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.anthropicApiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 512,
      system: systemPrompt,
      messages: messages.map(m => ({
        role: m.role,
        content: m.content,
      })),
      stream: true,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error('[AI] Anthropic error:', errText);
    throw new AppError('AI service unavailable. Try again.', 503);
  }

  // Stream SSE back to client
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const data = line.slice(6).trim();
        if (data === '[DONE]') {
          res.write('data: [DONE]\n\n');
          res.end();
          return;
        }

        try {
          const event = JSON.parse(data);
          if (event.type === 'content_block_delta' && event.delta?.text) {
            res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
          }
        } catch {
          // skip malformed chunks
        }
      }
    }
  } finally {
    res.write('data: [DONE]\n\n');
    res.end();
  }
}

// ─── POST /api/ai/proactive — check for alerts to push ──────────────────────
export async function getProactiveAlerts(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;

  if (!config.anthropicApiKey) {
    res.json({ alerts: [] });
    return;
  }

  const ctx = await getUserContext(userId);

  // Build a focused prompt that ONLY outputs JSON alerts
  const prompt = `You are a health & budget monitoring system. Analyze this user's data and return ONLY alerts that need immediate attention.

USER DATA:
- Budget: $${ctx.budget.foodSpent.toFixed(2)} spent of $${ctx.budget.foodAllocated.toFixed(2)} (${ctx.budget.percentUsed}% used)
- Pantry items: ${ctx.pantry.length}
- Mood: ${ctx.mood || 'unknown'}
- Heart Rate: ${ctx.biometrics?.heartRate || 'N/A'}
- Sleep Score: ${ctx.biometrics?.sleepScore || 'N/A'}

ALERT RULES:
1. Budget ≥ 75% used → yellow warning
2. Budget ≥ 90% used → red warning
3. Budget > 100% → critical overspend
4. Pantry has < 3 items → restock warning
5. Pantry is empty → restock critical
6. Sleep score < 60 → sleep warning
7. Heart rate > 100 at rest → health check suggestion

Respond ONLY with valid JSON, no other text:
{
  "alerts": [
    { "type": "budget" | "pantry" | "health" | "mood", "severity": "info" | "warning" | "critical", "title": "short title", "message": "1 sentence actionable message" }
  ]
}

Only include alerts where the rules are actually triggered. Return empty array if nothing to flag.`;

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.anthropicApiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 512,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    res.json({ alerts: [] });
    return;
  }

  const data = await response.json() as any;
  const rawText = data.content?.[0]?.text || '{"alerts":[]}';

  try {
    const cleaned = rawText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const parsed = JSON.parse(cleaned);
    res.json({ alerts: parsed.alerts || [] });
  } catch {
    res.json({ alerts: [] });
  }
}
