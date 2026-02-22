// ─── CUISINE GRADIENTS ───────────────────────────────────────────────────────
// Each cuisine maps to a start/end color for gradient headers and card backgrounds.
// No external image URLs needed — everything renders from these.

const CUISINE_GRADIENTS: Record<string, { start: string; end: string }> = {
  mediterranean: { start: '#F59E0B', end: '#FCD34D' },
  indian:        { start: '#EF4444', end: '#F87171' },
  thai:          { start: '#DC2626', end: '#FCA5A5' },
  mexican:       { start: '#16A34A', end: '#4ADE80' },
  japanese:      { start: '#7C3AED', end: '#A78BFA' },
  italian:       { start: '#EA580C', end: '#FB923C' },
  american:      { start: '#2563EB', end: '#60A5FA' },
  chinese:       { start: '#CA8A04', end: '#FDE047' },
  korean:        { start: '#059669', end: '#34D399' },
  african:       { start: '#D97706', end: '#FBBF24' },
  'middle-eastern': { start: '#0891B2', end: '#22D3EE' },
};

const CUISINE_EMOJIS: Record<string, string> = {
  mediterranean: '🫒',
  indian:        '🍛',
  thai:          '🌶️',
  mexican:       '🌮',
  japanese:      '🍱',
  italian:       '🍝',
  american:      '🍔',
  chinese:       '🥡',
  korean:        '🥘',
  african:       '🥣',
  'middle-eastern': '🧆',
};

export function getCuisineGradient(cuisine: string): { start: string; end: string } {
  return CUISINE_GRADIENTS[cuisine?.toLowerCase()] || { start: '#6366F1', end: '#818CF8' };
}

export function getCuisineEmoji(cuisine: string): string {
  return CUISINE_EMOJIS[cuisine?.toLowerCase()] || '🍽️';
}

export function getCuisineColor(cuisine: string): string {
  const g = getCuisineGradient(cuisine);
  return g.start;
}
