import type { CSSProperties } from 'react';

interface PictureProps {
  /** Source-set strings produced by scripts/sync-projects.ts */
  srcsetAvif: string;
  srcsetWebp: string;
  /** Fallback URL (smallest webp) */
  src: string;
  /** LQIP data URI shown until the image loads */
  lqip?: string;
  width: number;
  height: number;
  alt: string;
  sizes?: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  style?: CSSProperties;
}

/**
 * AVIF/WebP <picture> with LQIP blur-up and explicit dimensions (CLS = 0).
 * Images are pre-generated at build time by scripts/sync-projects.ts, so no
 * runtime optimizer is required on Cloudflare.
 */
export function Picture({
  srcsetAvif,
  srcsetWebp,
  src,
  lqip,
  width,
  height,
  alt,
  sizes = '100vw',
  className,
  imgClassName,
  priority = false,
  style,
}: PictureProps) {
  return (
    <span
      className={`block overflow-hidden ${className ?? ''}`}
      style={{
        aspectRatio: `${width} / ${height}`,
        backgroundImage: lqip ? `url(${lqip})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        ...style,
      }}
    >
      <picture>
        <source type="image/avif" srcSet={srcsetAvif} sizes={sizes} />
        <source type="image/webp" srcSet={srcsetWebp} sizes={sizes} />
        <img
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes={sizes}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          className={`h-full w-full object-cover ${imgClassName ?? ''}`}
        />
      </picture>
    </span>
  );
}
