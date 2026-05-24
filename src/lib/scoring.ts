import type { Dimension, ScoreResponse } from './types';

export const WEIGHTS: Record<Dimension, number> = {
  reply_hook: 3.0,
  quote_tweet_bait: 2.0,
  bookmark_potential: 2.0,
  profile_click_trigger: 2.0,
  dwell_time: 1.5,
  specificity: 1.5,
  hot_take_strength: 1.5,
  identity_pull: 1.5,
  compression: 1.0,
  block_risk: -3.0,
};

export const DIMENSION_LABELS: Record<Dimension, string> = {
  reply_hook: 'Reply hook',
  quote_tweet_bait: 'Quote-tweet bait',
  bookmark_potential: 'Bookmark potential',
  dwell_time: 'Dwell time',
  profile_click_trigger: 'Profile-click trigger',
  specificity: 'Specificity',
  compression: 'Compression',
  hot_take_strength: 'Hot-take strength',
  identity_pull: 'Identity pull',
  block_risk: 'Block risk (penalty)',
};

export function finalScore(scores: Record<Dimension, number>): number {
  let weightedSum = 0;
  let maxPossible = 0;
  for (const dim of Object.keys(WEIGHTS) as Dimension[]) {
    const w = WEIGHTS[dim];
    const v = clamp(scores[dim] ?? 0, 0, 10);
    weightedSum += w * v;
    if (w > 0) maxPossible += w * 10;
  }
  const normalized = (weightedSum / maxPossible) * 100;
  return Math.round(clamp(normalized, 0, 100));
}

export function scoreColor(score: number): 'red' | 'yellow' | 'green' {
  if (score < 40) return 'red';
  if (score < 70) return 'yellow';
  return 'green';
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

export function validateResponse(obj: unknown): obj is ScoreResponse {
  if (!obj || typeof obj !== 'object') return false;
  const r = obj as ScoreResponse;
  if (!r.scores || !r.rationale || !Array.isArray(r.suggestions)) return false;
  for (const dim of Object.keys(WEIGHTS) as Dimension[]) {
    if (typeof r.scores[dim] !== 'number') return false;
  }
  return true;
}
