import { useState, type ImgHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export const DEFAULT_TRIP_COVER_URL =
  'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800&auto=format&fit=crop&q=80';
export const LOCAL_FALLBACK_COVER_URL = '/images/dest-sapa-800.jpg';

export interface FallbackImageProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  fallbackSrc?: string;
}

export function FallbackImage({
  src,
  fallbackSrc = LOCAL_FALLBACK_COVER_URL,
  alt = '',
  className,
  onError,
  ...rest
}: FallbackImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const candidate = src?.trim() || DEFAULT_TRIP_COVER_URL;
  const resolvedSrc = failedSrc === candidate ? fallbackSrc : candidate;

  return (
    <img
      {...rest}
      src={resolvedSrc}
      alt={alt}
      onError={(event) => {
        if (resolvedSrc !== fallbackSrc) {
          setFailedSrc(candidate);
        }
        onError?.(event);
      }}
      className={cn('object-cover', className)}
    />
  );
}
