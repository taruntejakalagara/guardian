export interface Cuisine {
  id: string;
  name: string;
  emoji: string;
  defaultMoodTags: string[];
}

export const CUISINES: Cuisine[] = [
  { id: 'all',           name: 'All',           emoji: '🌍', defaultMoodTags: [] },
  { id: 'mediterranean', name: 'Mediterranean', emoji: '🫒', defaultMoodTags: ['anti-inflammatory', 'heart-healthy'] },
  { id: 'indian',        name: 'Indian',        emoji: '🍛', defaultMoodTags: ['adaptogenic', 'comfort-food'] },
  { id: 'thai',          name: 'Thai',          emoji: '🌶️', defaultMoodTags: ['energizing', 'anti-inflammatory'] },
  { id: 'mexican',       name: 'Mexican',       emoji: '🌮', defaultMoodTags: ['comfort-food', 'high-protein'] },
  { id: 'japanese',      name: 'Japanese',      emoji: '🍱', defaultMoodTags: ['balanced', 'anti-inflammatory'] },
  { id: 'italian',       name: 'Italian',       emoji: '🍝', defaultMoodTags: ['comfort-food', 'complex-carbs'] },
  { id: 'american',      name: 'American',      emoji: '🍔', defaultMoodTags: ['high-protein', 'energizing'] },
  { id: 'chinese',       name: 'Chinese',       emoji: '🥡', defaultMoodTags: ['balanced', 'adaptogenic'] },
  { id: 'korean',        name: 'Korean',        emoji: '🥘', defaultMoodTags: ['gut-health', 'anti-inflammatory'] },
  { id: 'african',       name: 'African',       emoji: '🥣', defaultMoodTags: ['high-protein', 'iron-rich'] },
  { id: 'middle-eastern',name: 'Middle Eastern',emoji: '🧆', defaultMoodTags: ['heart-healthy', 'high-protein'] },
];

// Helper: get cuisine by id
export function getCuisineById(id: string): Cuisine | undefined {
  return CUISINES.find((c) => c.id === id);
}

// Helper: get all cuisine ids except 'all'
export function getCuisineIds(): string[] {
  return CUISINES.filter((c) => c.id !== 'all').map((c) => c.id);
}
