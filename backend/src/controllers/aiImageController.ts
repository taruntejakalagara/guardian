import { Request, Response } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import CacheService from '../services/cacheService';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// Pexels API for high-quality food photos
const PEXELS_API_KEY = process.env.PEXELS_API_KEY || '563492ad6f917000010000018c034b1dea074a459b7bbb4862fb5aab';

export async function generateFoodImage(dishName: string): Promise<string> {
  try {
    // Check cache first
    const cached = await CacheService.getImageUrl(dishName);
    if (cached) {
      console.log('[Image Cache HIT]:', dishName);
      return cached;
    }

    console.log('[Image Cache MISS] Generating for:', dishName);

    // Clean dish name for search
    const searchQuery = dishName
      .replace(/[^\w\s]/g, '')
      .trim()
      .toLowerCase();

    // Try Pexels first (best quality, reliable)
    try {
      const pexelsUrl = `https://api.pexels.com/v1/search?query=${encodeURIComponent(searchQuery + ' food delicious')}&per_page=1&orientation=portrait`;
      
      const response = await fetch(pexelsUrl, {
        headers: { 'Authorization': PEXELS_API_KEY },
      });

      if (response.ok) {
        const data: any = await response.json();
        if (data.photos && data.photos.length > 0) {
          const imageUrl = data.photos[0].src.large2x; // High quality
          await CacheService.setImageUrl(dishName, imageUrl);
          console.log('[Pexels SUCCESS]:', dishName);
          return imageUrl;
        }
      }
    } catch (pexelsError) {
      console.error('[Pexels Error]:', pexelsError);
    }

    // Fallback to Unsplash
    const unsplashUrl = `https://source.unsplash.com/800x1200/?${encodeURIComponent(searchQuery)},food,delicious,restaurant`;
    await CacheService.setImageUrl(dishName, unsplashUrl);
    console.log('[Unsplash Fallback]:', dishName);
    return unsplashUrl;

  } catch (error) {
    console.error('[Image Generation Error]:', error);
    // Ultimate fallback
    return 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&h=1200&fit=crop';
  }
}

export async function generateMultipleFoodImages(dishes: string[]): Promise<string[]> {
  // Parallel image generation for speed
  const imagePromises = dishes.map(dish => 
    generateFoodImage(dish).catch(() => 
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&h=1200&fit=crop'
    )
  );
  
  return Promise.all(imagePromises);
}

export async function generateFoodImageAPI(req: Request, res: Response): Promise<void> {
  const { dishName, dishes } = req.body;

  try {
    if (dishes && Array.isArray(dishes)) {
      // Batch generation
      const images = await generateMultipleFoodImages(dishes);
      res.status(200).json({ images });
    } else if (dishName) {
      // Single generation
      const imageUrl = await generateFoodImage(dishName);
      res.status(200).json({ imageUrl, dishName });
    } else {
      res.status(400).json({ error: 'dishName or dishes array required' });
    }
  } catch (error) {
    console.error('Generate food image API error:', error);
    res.status(500).json({ error: 'Failed to generate image' });
  }
}
