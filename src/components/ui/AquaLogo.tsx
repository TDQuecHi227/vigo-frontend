import { useState } from 'react';
import { cn } from '@/utils/cn';

export function AquaLogo({ className }: { className?: string }) {
  const [imageFailed, setImageFailed] = useState(false);

  if (imageFailed) {
    return (
      <span className="inline-flex items-center font-black text-xl tracking-tight text-primary">
        ViGo
      </span>
    );
  }

  return (
    <img
      src="/images/vigo-logo.png"
      alt="ViGo"
      onError={() => setImageFailed(true)}
      className={cn('inline-block w-auto object-contain select-none', className)}
    />
  );
}
