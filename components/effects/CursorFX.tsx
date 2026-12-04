'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

const TargetCursor = dynamic(
  () => import('@/components/reactbits/animations/TargetCursor'),
  { ssr: false },
);
const ClickSpark = dynamic(
  () => import('@/components/reactbits/animations/ClickSpark'),
  { ssr: false },
);

/**
 * Site-wide cursor layer (desktop, fine pointers only):
 *  - TargetCursor: corner brackets that snap to interactive elements
 *  - ClickSpark: spark burst on every click
 * Both stop entirely for prefers-reduced-motion.
 */
export function CursorFX() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setEnabled(fine && !reduced);
  }, []);

  if (!enabled) return null;

  return (
    <>
      <TargetCursor
        targetSelector="a, button, [role='button'], input, textarea, summary"
        cursorColor="#c3f53c"
        cursorColorOnTarget="#ffffff"
        spinDuration={2.4}
        hoverDuration={0.22}
        parallaxOn
        hideDefaultCursor={false}
      />
      <ClickSpark
        sparkColor="#c3f53c"
        sparkSize={8}
        sparkRadius={26}
        sparkCount={7}
        duration={0.42}
        shape="star"
        glow={0.6}
        layer="front"
      />
    </>
  );
}
