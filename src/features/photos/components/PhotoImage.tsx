import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import type { TripPhoto } from '../types/photo.types';
import { photoLinkExpiresSoon, safePhotoUrl } from '../utils/photoRules';

export function PhotoImage({ photo, now, alt, large = false }: { photo: TripPhoto; now: number; alt: string; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  const url = safePhotoUrl(photo.downloadUrl);
  const expired = photoLinkExpiresSoon(photo, now, 0);
  if (!url || failed || expired) return <span role="img" aria-label={expired ? 'Liên kết ảnh đã hết hạn' : 'Chưa tải được ảnh'} className={`flex w-full flex-col items-center justify-center gap-2 bg-surface p-3 text-center text-xs leading-5 text-ink-secondary ${large ? 'min-h-64' : 'aspect-square'}`}><ImageOff size={24} /><span>{expired ? 'Liên kết ảnh đã hết hạn.' : 'Chưa tải được ảnh.'}<br />Làm mới album để thử lại.</span></span>;
  return <img src={url} alt={alt} loading={large ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} className={large ? 'max-h-[55dvh] min-h-40 w-full object-contain' : 'aspect-square w-full object-cover transition-transform duration-200 group-hover:scale-105'} />;
}
