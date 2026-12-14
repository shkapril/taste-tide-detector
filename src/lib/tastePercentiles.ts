import { translate } from '@/lib/i18n';

/**
 * Baseline taste distributions used to estimate where a user's score sits
 * among all quiz takers. Values are on the 0–10 UX scale.
 * (Reference distribution — replaced by real user data once a backend exists.)
 */

export interface TasteDistribution {
  key: string;
  label: string;
  emoji: string;
  mean: number;
  sd: number;
}

export const TASTE_DISTRIBUTIONS: TasteDistribution[] = [
  { key: 'sweet', label: 'Sweet', emoji: '🍫', mean: 6.2, sd: 1.9 },
  { key: 'sour', label: 'Sour', emoji: '🍋', mean: 4.8, sd: 2.0 },
  { key: 'rich', label: 'Rich', emoji: '🧈', mean: 5.9, sd: 1.8 },
  { key: 'bitter', label: 'Bitter', emoji: '☕', mean: 3.9, sd: 2.1 },
  { key: 'salty', label: 'Salty', emoji: '🧂', mean: 6.0, sd: 1.7 },
  { key: 'spicy', label: 'Spicy', emoji: '🌶️', mean: 5.4, sd: 2.3 },
  { key: 'umami', label: 'Umami', emoji: '🥫', mean: 5.7, sd: 1.9 },
];

/** Standard normal CDF (Abramowitz & Stegun approximation). */
function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p =
    d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

export interface TastePercentile extends TasteDistribution {
  score: number;
  /** 1–99: percentage of users this user scores above */
  percentile: number;
  /** Short human-readable comparison */
  blurb: string;
}

export interface LiveStat { mean: number; sd: number; n: number }

/** Uses real participant stats when a category has enough data (minSample), else the baseline. */
export function getTastePercentiles(
  scores: Record<string, number>,
  live: Record<string, LiveStat> = {},
  minSample = 20,
): (TastePercentile & { n: number; isLive: boolean })[] {
  return TASTE_DISTRIBUTIONS.map(base => {
    const l = live[base.key];
    const isLive = !!l && l.n >= minSample;
    const d = isLive ? { ...base, mean: l.mean, sd: Math.max(0.5, l.sd) } : base;
    const score = scores[d.key] ?? 0;
    const z = (score - d.mean) / d.sd;
    const pct = Math.min(99, Math.max(1, Math.round(normalCdf(z) * 100)));
    const top = 100 - pct;
    const taste = translate(d.label).toLowerCase();
    const blurb =
      pct >= 80
        ? translate('Top {n}% — you love {taste} far more than most', undefined, { n: Math.max(1, top), taste })
        : pct >= 60
        ? translate('Above average — more {taste} than {n}% of people', undefined, { n: pct, taste })
        : pct >= 40
        ? translate('Right around average for {taste}', undefined, { taste })
        : pct >= 20
        ? translate('Below average — less {taste} than most', undefined, { taste })
        : translate('Bottom {n}% — you avoid {taste}', undefined, { n: Math.max(1, pct), taste });
    return { ...d, score, percentile: pct, blurb, n: l?.n ?? 0, isLive };
  });
}
