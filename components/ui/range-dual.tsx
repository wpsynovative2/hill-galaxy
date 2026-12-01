/** Two thumbs on one track, for a from–to range. */
export function RangeDual({
  min,
  max,
  step = 1,
  value,
  onChange,
  label,
}: {
  min: number;
  max: number;
  step?: number;
  value: [number, number];
  onChange: (v: [number, number]) => void;
  label: string;
}) {
  const [lo, hi] = value;
  const pct = (v: number) => ((v - min) / Math.max(1, max - min)) * 100;
  return (
    <div className="relative h-11" data-own-gesture="">
      <span className="absolute inset-x-[1.375rem] top-1/2 h-px -translate-y-1/2 bg-line" aria-hidden="true" />
      <span
        className="absolute top-1/2 h-px -translate-y-1/2 bg-gold-500"
        aria-hidden="true"
        style={{ left: `calc(1.375rem + (100% - 2.75rem) * ${pct(lo) / 100})`, right: `calc(1.375rem + (100% - 2.75rem) * ${1 - pct(hi) / 100})` }}
      />
      <input
        type="range"
        className="range-dual"
        min={min}
        max={max}
        step={step}
        value={lo}
        aria-label={`${label}, from`}
        onChange={(e) => onChange([Math.min(Number(e.target.value), hi), hi])}
      />
      <input
        type="range"
        className="range-dual"
        min={min}
        max={max}
        step={step}
        value={hi}
        aria-label={`${label}, to`}
        onChange={(e) => onChange([lo, Math.max(Number(e.target.value), lo)])}
      />
    </div>
  );
}
