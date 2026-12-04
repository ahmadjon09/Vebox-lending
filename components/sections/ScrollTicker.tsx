'use client';

import dynamic from 'next/dynamic';

const ScrollVelocity = dynamic(
  () => import('@/components/reactbits/text/ScrollVelocity'),
  { ssr: false },
);

/**
 * Kinetic type strip between sections — velocity reacts to scroll speed.
 */
export function ScrollTicker({
  items,
  direction = 'left',
}: {
  items: string[];
  direction?: 'left' | 'right';
}) {
  return (
    <div className="relative overflow-hidden border-y border-hairline py-5" aria-hidden>
      <ScrollVelocity
        texts={[items.join('   ·   ').toUpperCase()]}
        velocity={direction === 'right' ? -90 : 90}
        numCopies={4}
        separator="   ·   "
        pauseOnHover
        fadeEdges
        skewWithVelocity={0.6}
        gap={28}
        className="font-display text-[clamp(1.4rem,3.4vw,2.4rem)] font-semibold tracking-tight text-paper/20 uppercase"
      />
    </div>
  );
}
