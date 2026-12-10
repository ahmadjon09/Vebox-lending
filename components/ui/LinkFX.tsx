import { type ReactNode } from 'react';
import { Link } from '@/i18n/routing';
import type { SiteLocale } from '@/lib/site';

interface LinkFXProps {
  href: string;
  children: ReactNode;
  className?: string;
  locale?: SiteLocale;
  external?: boolean;
  trailing?: ReactNode;
  /** Kept for API compatibility; the effect is now CSS-only. */
  scramble?: number;
}

/**
 * Animated link: accent underline sweep on hover, 120 ms colour transition.
 * Previously wrapped GSAP ScrambledText; a pure CSS underline keeps the same
 * feel without shipping the animation engine on every page.
 */
export function LinkFX({ href, children, className = '', locale, external, trailing }: LinkFXProps) {
  const cls = `group relative inline-flex items-center gap-1.5 transition-colors duration-150 ${className}`;
  const inner = (
    <>
      <span className="relative">
        {children}
        <span
          aria-hidden
          className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-accent transition-transform duration-200 ease-out group-hover:scale-x-100"
        />
      </span>
      {trailing}
    </>
  );
  if (external) {
    return (
      <a href={href} className={cls} rel="noopener noreferrer" target={href.startsWith('http') ? '_blank' : undefined}>
        {inner}
      </a>
    );
  }
  return (
    <Link href={href} locale={locale} className={cls}>
      {inner}
    </Link>
  );
}
