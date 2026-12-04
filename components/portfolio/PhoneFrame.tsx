import Image from 'next/image';
import type { ReactNode } from 'react';

/**
 * Realistic phone mockup — the frame asset is a photographed iPhone 15 Pro
 * shell (public/mockups/iphone-frame.png) with the screen area cut out and the
 * dynamic island / camera kept in place. Children render inside the screen
 * cut-out; the frame image paints on top so the bezels and island overlap the
 * screenshot naturally.
 */
export function PhoneFrame({
  children,
  width = 220,
  className = '',
  decorative = true,
}: {
  children: ReactNode;
  width?: number;
  className?: string;
  decorative?: boolean;
}) {
  return (
    <div
      className={`relative mx-auto ${className}`}
      style={{ width }}
      aria-hidden={decorative ? true : undefined}
    >
      {/* screen content (below the frame) */}
      <div
        className="absolute overflow-hidden rounded-[9%]"
        style={{ left: '5.91%', top: '2.5%', width: '88.61%', height: '95.1%' }}
      >
        {children}
      </div>

      {/* phone shell on top: bezels, dynamic island, side buttons */}
      <Image
        src="/mockups/iphone-frame.png"
        alt=""
        width={474}
        height={959}
        priority={false}
        className="pointer-events-none relative block h-auto w-full select-none drop-shadow-[0_28px_48px_rgba(0,0,0,0.55)]"
        draggable={false}
      />
    </div>
  );
}
