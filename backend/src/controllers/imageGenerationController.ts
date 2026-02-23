import { Request, Response } from 'express';
import CacheService from '../services/cacheService';

// ─── CURATED FOOD IMAGES BY CATEGORY ─────────────────────────────────────────
// High-quality Unsplash direct links (hotlinking allowed per Unsplash API terms)
const FOOD_IMAGES: Record<string, string[]> = {
  chicken: [
    'https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=600&h=400&fit=crop',
  ],
  salad: [
    'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1607532941433-304659e8198a?w=600&h=400&fit=crop',
  ],
  bowl: [
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1590301157890-4810ed352733?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1604152135912-04a022e23696?w=600&h=400&fit=crop',
  ],
  breakfast: [
    'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1482049016688-2d3e1b311543?w=600&h=400&fit=crop',
  ],
  sandwich: [
    'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1553909489-cd47e0907980?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1521390188846-e2a3a97453a0?w=600&h=400&fit=crop',
  ],
  pasta: [
    'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=600&h=400&fit=crop',
  ],
  steak: [
    'https://images.unsplash.com/photo-1558030006-450675393462?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1600891964092-4316c288032e?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&h=400&fit=crop',
  ],
  seafood: [
    'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1580476262798-bddd9f4b7369?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=600&h=400&fit=crop',
  ],
  soup: [
    'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1603105037880-880cd4edfb0d?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1588566565463-180a5b2090d2?w=600&h=400&fit=crop',
  ],
  vegetarian: [
    'https://images.unsplash.com/photo-1543339308-d595c4b0ea0e?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1540914124281-342587941389?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1574484284002-952d92456975?w=600&h=400&fit=crop',
  ],
  default: [
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&h=400&fit=crop',
  ],
};

// Track used images to avoid duplicates within a session
let usedImages = new Set<string>();

function pickImage(dishName: string): string {
  const lower = dishName.toLowerCase();
  
  // Match dish name to category
  let category = 'default';
  const keywords: [string, string][] = [
    ['chicken', 'chicken'], ['salad', 'salad'], ['bowl', 'bowl'],
    ['breakfast', 'breakfast'], ['omelette', 'breakfast'], ['eggs', 'breakfast'], ['pancake', 'breakfast'],
    ['sandwich', 'sandwich'], ['wrap', 'sandwich'], ['burger', 'sandwich'],
    ['pasta', 'pasta'], ['spaghetti', 'pasta'], ['noodle', 'pasta'],
    ['steak', 'steak'], ['beef', 'steak'], ['lamb', 'steak'], ['grill', 'steak'],
    ['salmon', 'seafood'], ['fish', 'seafood'], ['shrimp', 'seafood'], ['tuna', 'seafood'],
    ['soup', 'soup'], ['chili', 'soup'], ['stew', 'soup'],
    ['veggie', 'vegetarian'], ['tofu', 'vegetarian'], ['vegan', 'vegetarian'],
  ];
  
  for (const [kw, cat] of keywords) {
    if (lower.includes(kw)) { category = cat; break; }
  }

  const images = FOOD_IMAGES[category];
  // Find an unused image
  for (const img of images) {
    if (!usedImages.has(img)) {
      usedImages.add(img);
      return img;
    }
  }
  // All used — reset and pick first
  usedImages.clear();
  usedImages.add(images[0]);
  return images[0];
}

export async function generateDishImage(dishName: string): Promise<string> {
  try {
    const cached = await CacheService.getImageUrl(dishName);
    if (cached) return cached;

    const imageUrl = pickImage(dishName);
    await CacheService.setImageUrl(dishName, imageUrl);
    console.log(`[Image] ${dishName} → ${imageUrl.substring(0, 60)}...`);
    return imageUrl;
  } catch (error) {
    console.error('Image selection error:', error);
    return FOOD_IMAGES.default[0];
  }
}

export async function generateAIDishImage(req: Request, res: Response): Promise<void> {
  const { dishName } = req.body;
  if (!dishName) { res.status(400).json({ error: 'Dish name required' }); return; }

  try {
    const imageUrl = await generateDishImage(dishName);
    res.status(200).json({ imageUrl, dishName });
  } catch (error) {
    console.error('Generate AI dish image error:', error);
    res.status(500).json({ error: 'Failed to generate image' });
  }
}
