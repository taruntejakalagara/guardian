import { Request, Response } from 'express';
import pool from '../db/pool';

export async function getPersonalizedRecipes(req: Request, res: Response): Promise<void> {
  const userId = (req as any).userId;

  if (!userId) {
    res.status(400).json({ error: 'User ID required' });
    return;
  }

  try {
    // Get user preferences
    const userResult = await pool.query(
      `SELECT cuisine_preferences, meat_preferences, fitness_goals FROM users WHERE user_id = $1`,
      [userId]
    );

    const user = userResult.rows[0];
    const cuisinePrefs = user?.cuisine_preferences || [];
    const meatPrefs = user?.meat_preferences || [];

    // Get recipes that match user preferences
    let query = `
      SELECT r.* FROM recipes r
      WHERE 1=1
    `;
    
    const params: any[] = [];
    
    // Filter by cuisine preferences
    if (cuisinePrefs.length > 0) {
      params.push(cuisinePrefs);
      query += ` AND r.cuisine = ANY($${params.length})`;
    }

    // Filter by dietary restrictions
    if (meatPrefs.includes('vegetarian')) {
      query += ` AND r.is_vegetarian = true`;
    } else if (meatPrefs.includes('vegan')) {
      query += ` AND r.is_vegan = true`;
    }

    query += ` ORDER BY RANDOM() LIMIT 20`;

    const recipesResult = await pool.query(query, params);

    res.status(200).json({
      recipes: recipesResult.rows,
      filteredBy: {
        cuisines: cuisinePrefs,
        dietary: meatPrefs,
      },
    });
  } catch (error) {
    console.error('Get personalized recipes error:', error);
    res.status(500).json({ error: 'Failed to get recipes' });
  }
}
