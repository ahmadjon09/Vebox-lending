/**
 * Kinetic type strip between sections. Pure CSS marquee (the `marquee-track`
 * keyframe in globals.css) — it used to need GSAP + a rAF loop per frame.
 * Duplicated content is aria-hidden so screen readers read the words once.
 */
export function ScrollTicker({
  items,
  direction = 'left',
}: {
  items: string[];
  direction?: 'left' | 'right';
}) {
  const row = [...items, ...items];
  return (
    <div className="marquee-mask relative overflow-hidden border-y border-hairline py-5 select-none">
      <div
        className="marquee-track flex items-center gap-8"
        style={direction === 'right' ? { animationDirection: 'reverse' } : undefined}
      >
        {row.map((word, i) => (
          <span
            key={`${word}-${i}`}
            aria-hidden={i >= items.length}
            className="flex items-center gap-8 font-display text-[clamp(1.1rem,2.4vw,1.7rem)] font-semibold tracking-tight whitespace-nowrap text-paper/70"
          >
            {word}
            <span className="h-1.5 w-1.5 rounded-full bg-accent/70" aria-hidden />
          </span>
        ))}
      </div>
    </div>
  );
}
