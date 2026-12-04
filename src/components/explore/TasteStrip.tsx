import { tasteKeys, type TasteKey } from '@/data/venues';
import { tasteLabel } from '@/lib/tasteProfile';

/** Tiny bar strip of a menu's estimated taste; bars for the user's top tastes are highlighted. */
export default function TasteStrip({ taste, highlight }: { taste: Record<TasteKey, number>; highlight: string[] }) {
  return (
    <div className="flex gap-[3px] items-end h-[22px]" aria-label={tasteKeys.map(k => `${tasteLabel(k)} ${taste[k]}`).join(', ')}>
      {tasteKeys.map(k => <span key={k} title={`${tasteLabel(k)} ${taste[k]}/10`} className={`w-3 rounded-t-sm ${highlight.includes(k) ? 'bg-primary' : 'bg-border'}`} style={{ height: `${Math.max(2, taste[k] * 10)}%` }} />)}
    </div>
  );
}
