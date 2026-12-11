import { supabase } from '@/integrations/supabase/client';
import { cardSlug, myTasteCard } from '@/lib/tasteCards';
import { readTasteProfile } from '@/lib/tasteProfile';

// A separate random id, never the quiz-statistics session, so likes cannot be linked to quiz answers.
const DEVICE_KEY = 'likeDeviceId';
export const MAX_SHARED_LIKES = 300;

/** What a device shares: its newest likes under its own taste card, or nothing to remove when it never shared. */
export function likesToShare(saved: string[], card: string | null, sharedBefore: boolean) {
  if (!card && !sharedBefore) return null;
  return { card, venues: card ? [...new Set(saved)].slice(-MAX_SHARED_LIKES) : [] };
}

/** Anonymously mirrors this device's likes under its taste card; likes still work when this fails. */
export async function shareLikes(saved: string[]) {
  try {
    const { scores, completed } = readTasteProfile();
    const mine = myTasteCard(scores, completed);
    const payload = likesToShare(saved, mine ? cardSlug(mine) : null, !!localStorage.getItem(DEVICE_KEY));
    if (!payload) return;
    let device = localStorage.getItem(DEVICE_KEY);
    if (!device) { device = crypto.randomUUID(); localStorage.setItem(DEVICE_KEY, device); }
    await supabase.rpc('sync_venue_likes', { p_device: device, p_card: payload.card as string, p_venues: payload.venues });
  } catch {
    /* offline etc. — likes stay on this device */
  }
}

/** Like totals per place from people holding one taste card. */
export async function fetchCardLikes(card: string): Promise<Record<string, number>> {
  const { data, error } = await supabase.rpc('get_card_likes', { p_card: card });
  if (error) throw error;
  return Object.fromEntries((data ?? []).map(r => [r.venue_id, Number(r.likes)]));
}
