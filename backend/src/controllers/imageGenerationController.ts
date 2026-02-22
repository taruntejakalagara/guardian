import { Request, Response } from 'express';
import { GoogleGenerativeAI, ImageGenerateContentRequest } from '@google/generative-ai';
import CacheService from '../services/cacheService';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function generateDishImage(dishName: string): Promise<string> {
  try {
    // CHECK CACHE FIRST
    const cached = await CacheService.getImageUrl(dishName);
    if (cached) return cached;

    // Use Gemini Imagen to generate food images
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `Generate a photorealistic, appetizing image of: ${dishName}. 
Style: Professional food photography, natural lighting, restaurant quality, vibrant colors, beautiful plating.
Angle: 45-degree overhead view on a clean white plate with garnish.
Make it look delicious and Instagram-worthy!`;

    const result = await model.generateContent(prompt);
    
    // For now, use Unsplash as fallback until Gemini Imagen is available
    // TODO: Replace with actual Gemini Imagen API when available
    const searchQuery = dishName.replace(/[^\w\s]/g, '').trim().toLowerCase();
    const imageUrl = `https://source.unsplash.com/800x800/?${encodeURIComponent(searchQuery)},food,gourmet,restaurant`;

    await CacheService.setImageUrl(dishName, imageUrl);
    return imageUrl;
    
  } catch (error) {
    console.error('Image generation error:', error);
    return 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&h=800&fit=crop';
  }
}

export async function generateAIDishImage(req: Request, res: Response): Promise<void> {
  const { dishName } = req.body;

  if (!dishName) {
    res.status(400).json({ error: 'Dish name required' });
    return;
  }

  try {
    const imageUrl = await generateDishImage(dishName);
    res.status(200).json({ imageUrl, dishName });
  } catch (error) {
    console.error('Generate AI dish image error:', error);
    res.status(500).json({ error: 'Failed to generate image' });
  }
}
