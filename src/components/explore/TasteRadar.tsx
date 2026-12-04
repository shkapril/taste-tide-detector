import { tasteKeys, type TasteKey } from '@/data/venues';
import { tasteLabel } from '@/lib/tasteProfile';

interface Props {
  scores: Partial<Record<TasteKey, number>>;
  completed: string[];
  compare?: Record<TasteKey, number>;
}

/** Seven-axis taste chart; uncompleted tastes sit at 0 and are labelled with a dash. */
export default function TasteRadar({ scores, completed, compare }: Props) {
  const c = 150, r = 110;
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / tasteKeys.length;
    return [c + Math.cos(a) * r * (v / 10), c + Math.sin(a) * r * (v / 10)];
  };
  const value = (k: TasteKey) => (completed.includes(k) ? Math.min(10, Math.max(0, scores[k] ?? 0)) : 0);
  const poly = (fn: (k: TasteKey) => number) => tasteKeys.map((k, i) => pt(i, fn(k)).join(',')).join(' ');
  return (
    <svg viewBox="-50 -14 400 330" role="img" aria-label="Seven-axis taste chart" className="w-full max-w-[320px] mx-auto block">
      {[2.5, 5, 7.5, 10].map(l => <polygon key={l} points={poly(() => l)} className="fill-none stroke-border" />)}
      {tasteKeys.map((k, i) => { const [x, y] = pt(i, 10); return <line key={k} x1={c} y1={c} x2={x} y2={y} className="stroke-border" />; })}
      {compare && <polygon points={poly(k => compare[k])} className="fill-accent/30 stroke-accent-foreground/40" strokeDasharray="4 3" strokeWidth={1.5} />}
      <polygon points={poly(value)} className="fill-primary/20 stroke-primary" strokeWidth={2.5} />
      {tasteKeys.map((k, i) => { const [x, y] = pt(i, value(k)); return <circle key={k} cx={x} cy={y} r={3.5} className="fill-primary" />; })}
      {tasteKeys.map((k, i) => {
        const [x, y] = pt(i, 12.4);
        return (
          <text key={k} x={x} y={y} textAnchor="middle" dominantBaseline="middle" className="fill-muted-foreground text-[11px]">
            {tasteLabel(k)} <tspan className="fill-foreground font-semibold">{completed.includes(k) ? value(k).toFixed(1) : '–'}</tspan>
          </text>
        );
      })}
    </svg>
  );
}
