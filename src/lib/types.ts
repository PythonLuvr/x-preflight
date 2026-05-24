export type Dimension =
  | 'reply_hook'
  | 'quote_tweet_bait'
  | 'bookmark_potential'
  | 'dwell_time'
  | 'profile_click_trigger'
  | 'specificity'
  | 'compression'
  | 'hot_take_strength'
  | 'identity_pull'
  | 'block_risk';

export interface ScoreResponse {
  scores: Record<Dimension, number>;
  rationale: Record<Dimension, string>;
  suggestions: Array<{ rewrite: string; reason: string }>;
}

export interface Settings {
  daemonUrl: string;
  bearer: string;
  model: 'flash' | 'pro';
  autoOpen: boolean;
  theme: 'auto' | 'light' | 'dark';
}

export const DEFAULT_SETTINGS: Settings = {
  daemonUrl: 'http://127.0.0.1:7321',
  bearer: '',
  model: 'flash',
  autoOpen: false,
  theme: 'auto',
};
