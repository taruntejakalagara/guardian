import { Request, Response } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import pool from '../db/pool';
import { AppError } from '../middleware/errorHandler';
import { incrementUsage } from '../middleware/subscription';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// ═══════════════════════════════════════════════════════════════════════════
// FOOD RECOGNITION CONTROLLER
// Ported from hh/backend/server.py (lines 461-530) → TypeScript
// Uses Gemini vision to identify food from photos and estimate nutrition
// ═══════════════════════════════════════════════════════════════════════════

// ─── RECOGNIZE FOOD FROM IMAGE ───────────────────────────────────────────────
export async function recognizeFood(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { image_base64, mime_type } = req.body;

  if (!image_base64) {
    throw new AppError('image_base64 is required', 400);
  }

  const mimeType = mime_type || 'image/jpeg';

  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: { temperature: 0.2, maxOutputTokens: 1000 },
  });

  const prompt = `Analyze this food image and identify what's being shown.

Return ONLY a JSON object (no markdown, no backticks):
{
  "food_name": "name of the dish/food",
  "confidence": 0.85,
  "cuisine": "cuisine type",
  "description": "brief description",
  "portion_size": "estimated portion (e.g., '1 plate', '1 bowl', '1 serving')",
  "nutrition_estimate": {
    "calories": 450,
    "protein": 30,
    "carbs": 45,
    "fat": 15,
    "fiber": 5
  },
  "ingredients_detected": ["ingredient1", "ingredient2"],
  "dietary_tags": ["vegetarian", "gluten-free"],
  "meal_type": "breakfast|lunch|dinner|snack",
  "healthiness_score": 7,
  "guardian_tip": "A caring, encouraging tip about this food choice"
}

If you cannot identify the food, set confidence to 0 and food_name to "Unknown".`;

  try {
    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          mimeType,
          data: image_base64,
        },
      },
    ]);

    let text = result.response.text().trim();
    text = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();

    const recognition = JSON.parse(text);

    // Store recognition result
    await pool.query(
      `INSERT INTO food_recognitions (user_id, recognized_food, confidence, nutrition_data)
       VALUES ($1, $2, $3, $4)`,
      [userId, recognition.food_name, recognition.confidence, JSON.stringify(recognition)]
    );

    // Increment usage
    await incrementUsage(userId, 'photo_scans');

    res.status(200).json({
      recognition,
      can_log_meal: recognition.confidence > 0.5,
    });

  } catch (error: any) {
    console.error('[Food Recognition] Error:', error);
    if (error instanceof SyntaxError) {
      throw new AppError('Failed to parse AI food recognition response', 500);
    }
    throw new AppError(`Food recognition failed: ${error.message}`, 500);
  }
}

// ─── GET RECOGNITION HISTORY ─────────────────────────────────────────────────
export async function getRecognitionHistory(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);

  const result = await pool.query(
    `SELECT * FROM food_recognitions
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT $2`,
    [userId, limit]
  );

  res.status(200).json({ recognitions: result.rows });
}
