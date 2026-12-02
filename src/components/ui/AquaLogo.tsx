import { useState } from 'react';
import { cn } from '@/utils/cn';

const maskStyle = {
  maskImage: "url('/images/vigo-logo.png')",
  WebkitMaskImage: "url('/images/vigo-logo.png')",
  maskRepeat: 'no-repeat',
  WebkitMaskRepeat: 'no-repeat',
  maskPosition: 'left center',
  WebkitMaskPosition: 'left center',
  maskSize: 'contain',
  WebkitMaskSize: 'contain',
} as const;

export function AquaLogo({ className }: { className?: string }) {
  const [imageFailed, setImageFailed] = useState(false);

  if (imageFailed) {
    return (
      <span className="inline-flex items-center font-black text-xl tracking-tight text-[#1F5E62]">
        ViGo
      </span>
    );
  }

  return (
    <>
      <img
        src="/images/vigo-logo.png"
        alt=""
        aria-hidden="true"
        className="sr-only"
        onError={() => setImageFailed(true)}
      />
      <span
        role="img"
        aria-label="ViGo"
        className={cn(
          'inline-block forced-colors:hidden bg-gradient-to-r from-[#2B7A7E] via-[#4FAEB3] to-[#85CED1]',
          className
        )}
        style={maskStyle}
      />
      <span className="hidden forced-colors:inline font-black text-xl tracking-tight">ViGo</span>
    </>
  );
}
