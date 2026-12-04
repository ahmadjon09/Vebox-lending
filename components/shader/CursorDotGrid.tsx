'use client';

import dynamic from 'next/dynamic';

const DotGrid = dynamic(
  () => import('@/components/reactbits/backgrounds/DotGrid'),
  { ssr: false },
);

/** Cursor-reactive dot field (loaded client-side only, on demand). */
export function CursorDotGrid() {
  return (
    <DotGrid
      dotSize={3.2}
      gap={26}
      baseColor="#2a3326"
      activeColor="#c3f53c"
      proximity={130}
      strength={0.22}
      glow={0.7}
      mouseInteraction
      clickShock={false}
      paused={false}
      dpr={1.5}
      fade={0.4}
    />
  );
}
