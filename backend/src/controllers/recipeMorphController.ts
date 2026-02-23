import { Request, Response } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import pool from '../db/pool';
import { AppError } from '../middleware/errorHandler';
import { incrementUsage } from '../middleware/subscription';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// ═══════════════════════════════════════════════════════════════════════════
// RECIPE MORPH CONTROLLER
// Ported from hh/backend/server.py (lines 802-920) → TypeScript
// Transforms recipes between cuisines while preserving cooking method
// ═══════════════════════════════════════════════════════════════════════════

const SUPPORTED_CUISINES = [
  'Indian', 'Italian', 'Mexican', 'Chinese', 'Japanese', 'Thai', 'Korean',
  'American', 'Mediterranean', 'Middle Eastern', 'French', 'Ethiopian',
  'Vietnamese', 'Brazilian', 'Greek', 'Turkish', 'Spanish', 'Moroccan',
];

// ─── MORPH RECIPE ────────────────────────────────────────────────────────────
export async function morphRecipe(req: Request, res: Response): Promise<void> {
  const userId = req.userId!;
  const { recipe_id, target_cuisine } = req.body;

  if (!recipe_id || !target_cuisine) {
    throw new AppError('recipe_id and target_cuisine are required', 400);
  }

  if (!SUPPORTED_CUISINES.some(c => c.toLowerCase() === target_cuisine.toLowerCase())) {
    throw new AppError(`Unsupported cuisine. Choose from: ${SUPPORTED_CUISINES.join(', ')}`, 400);
  }

  // Get original recipe with ingredients
  const recipeResult = await pool.query(
    'SELECT * FROM recipes WHERE recipe_id = $1',
    [recipe_id]
  );

  if (recipeResult.rows.length === 0) throw new AppError('Recipe not found', 404);
  const original = recipeResult.rows[0];

  const ingredientsResult = await pool.query(
    'SELECT * FROM recipe_ingredients WHERE recipe_id = $1 ORDER BY id',
    [recipe_id]
  );

  const ingredients = ingredientsResult.rows;
  const ingredientsText = ingredients.map(i => `- ${i.quantity} ${i.unit} ${i.ingredient_name}`).join('\n');
  const instructionsArr = original.instructions || [];
  const instructionsText = (Array.isArray(instructionsArr) ? instructionsArr : []).map((s: string, i: number) => `${i + 1}. ${s}`).join('\n');

  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: { temperature: 0.7, maxOutputTokens: 2000 },
  });

  const prompt = `Transform this ${original.cuisine} recipe into ${target_cuisine} style.

ORIGINAL RECIPE:
Title: ${original.name}
Cuisine: ${original.cuisine}

Ingredients:
${ingredientsText}

Instructions:
${instructionsText}

Prep Time: ${original.prep_time_min} minutes
Cook Time: ${original.cook_time_min} minutes
Servings: ${original.servings}

REQUIREMENTS:
1. Keep the cooking method similar (if baked, keep baked; if stir-fried, keep stir-fried)
2. Maintain similar nutritional profile
3. Replace ingredients with culturally appropriate ${target_cuisine} alternatives
4. Adapt spices, seasonings, and flavors to match ${target_cuisine} cuisine
5. Keep prep and cook times roughly the same

Return ONLY a JSON object (no markdown, no backticks):
{
  "name": "new ${target_cuisine}-style recipe title",
  "description": "brief description of the morphed recipe",
  "cuisine": "${target_cuisine}",
  "ingredients": [
    {"ingredient_name": "name", "quantity": 1, "unit": "cup", "is_optional": false}
  ],
  "instructions": ["step 1", "step 2"],
  "prep_time_min": 15,
  "cook_time_min": 30,
  "servings": 4,
  "estimated_cost": 12.00,
  "nutritional_info": {"calories": 450, "protein": 30, "carbs": 45, "fat": 15},
  "dietary_tags": ["${target_cuisine.toLowerCase()}"],
  "mood_tags": [],
  "changes_explanation": "Detailed explanation of what changed and why"
}`;

  try {
    const result = await model.generateContent(prompt);
    let text = result.response.text().trim();
    text = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();

    const morphedData = JSON.parse(text);
    const changesExplanation = morphedData.changes_explanation || '';

    // Insert morphed recipe
    const morphedResult = await pool.query(
      `INSERT INTO recipes (name, cuisine, tier, estimated_cost, prep_time_min, cook_time_min, servings,
         mood_tags, dietary_tags, nutritional_info, source_type, morphed_from, creator_id, instructions)
       VALUES ($1, $2, 'standard', $3, $4, $5, $6, $7, $8, $9, 'morphed', $10, $11, $12)
       RETURNING *`,
      [
        morphedData.name,
        target_cuisine,
        morphedData.estimated_cost || original.estimated_cost,
        morphedData.prep_time_min || original.prep_time_min,
        morphedData.cook_time_min || original.cook_time_min,
        morphedData.servings || original.servings,
        morphedData.mood_tags || original.mood_tags || [],
        morphedData.dietary_tags || [target_cuisine.toLowerCase()],
        JSON.stringify(morphedData.nutritional_info || {}),
        recipe_id,
        userId,
        morphedData.instructions || [],
      ]
    );

    const morphedRecipe = morphedResult.rows[0];

    // Insert morphed ingredients
    if (morphedData.ingredients && Array.isArray(morphedData.ingredients)) {
      for (const ing of morphedData.ingredients) {
        await pool.query(
          `INSERT INTO recipe_ingredients (recipe_id, ingredient_name, quantity, unit, is_optional)
           VALUES ($1, $2, $3, $4, $5)`,
          [morphedRecipe.recipe_id, ing.ingredient_name, ing.quantity || 1, ing.unit || 'unit', ing.is_optional || false]
        );
      }
    }

    // Increment usage
    await incrementUsage(userId, 'recipe_morphs');

    // Fetch back morphed ingredients
    const morphedIngredients = await pool.query(
      'SELECT * FROM recipe_ingredients WHERE recipe_id = $1',
      [morphedRecipe.recipe_id]
    );

    res.status(201).json({
      original: { ...original, ingredients },
      morphed: { ...morphedRecipe, ingredients: morphedIngredients.rows },
      changes_explanation: changesExplanation,
      supported_cuisines: SUPPORTED_CUISINES,
    });

  } catch (error: any) {
    console.error('[Recipe Morph] Error:', error);
    if (error instanceof SyntaxError) {
      throw new AppError('Failed to parse AI response for recipe morphing', 500);
    }
    throw error;
  }
}

// ─── GET SUPPORTED CUISINES ──────────────────────────────────────────────────
export async function getSupportedCuisines(_req: Request, res: Response): Promise<void> {
  res.status(200).json({ cuisines: SUPPORTED_CUISINES });
}
