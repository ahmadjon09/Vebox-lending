'use client';

import { type ReactNode } from 'react';
import { Link } from '@/i18n/routing';
import type { SiteLocale } from '@/lib/site';
import ScrambledText from '@/components/reactbits/text/ScrambledText';

interface LinkFXProps {
  href: string;
  locale?: SiteLocale;
  external?: boolean;
  children: string;
  className?: string;
  /** scramble radius in px — set 0 to disable the scramble effect */
  scramble?: number;
  /** optional element rendered after the label (e.g. an arrow icon) */
  trailing?: ReactNode;
}

/**
 * Animated link (React Bits ScrambledText + underline sweep):
 * on hover the letters briefly scramble near the cursor and an accent
 * underline draws itself under the label.
 */
export function LinkFX({
  href,
  locale,
  external,
  children,
  className = '',
  scramble = 26,
  trailing,
}: LinkFXProps) {
  const inner = (
    <span className="group/link relative inline-flex items-center gap-2">
      <span className="relative inline-block">
      {scramble > 0 ? (
        <ScrambledText
          className="inline-block"
          radius={scramble}
          duration={0.55}
          speed={0.9}
          scrambleChars="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&"
          effect="scramble"
          strength={0.6}
          trail={0.25}
        >
          {children}
        </ScrambledText>
      ) : (
        <span className="inline-block">{children}</span>
      )}
        {/* underline sweep */}
        <span
          aria-hidden
          className="pointer-events-none absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-accent transition-transform duration-250 ease-out group-hover/link:scale-x-100"
        />
      </span>
      {trailing}
    </span>
  );

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`transition-colors duration-150 hover:text-accent ${className}`}
      >
        {inner}
      </a>
    );
  }

  return (
    <Link
      href={href}
      {...(locale ? { locale } : {})}
      className={`transition-colors duration-150 hover:text-accent ${className}`}
    >
      {inner}
    </Link>
  );
}
