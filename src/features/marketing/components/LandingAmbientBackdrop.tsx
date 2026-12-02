import { useEffect, useRef, useState } from 'react';

/**
 * @file LandingAmbientBackdrop.tsx
 * @description Nền động nhẹ nhàng theo chủ đề bản đồ & hành trình du lịch:
 * - Đường đồng mức địa hình mờ (topographic contours)
 * - Tuyến hành trình nét đứt + chấm sáng di chuyển bám theo đúng kích thước thực (1:1 px)
 *   nên không bao giờ bị cắt mất nét hay bóp méo hình tròn khi đổi kích thước màn hình.
 */
export function LandingAmbientBackdrop() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (w > 0 && h > 0) {
        setSize((prev) => {
          if (prev.w === w && Math.abs(prev.h - h) < 120) return prev;
          return { w, h };
        });
      }
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { w, h } = size;
  const isSmall = w < 640;
  const padX = isSmall ? Math.max(16, Math.round(w * 0.055)) : Math.max(32, Math.round(w * 0.065));
  const leftX = padX;
  const rightX = w - padX;

  const p1 = { x: leftX, y: Math.round(h * 0.06) };
  const p2 = { x: isSmall ? rightX : Math.round(leftX + w * 0.02), y: Math.round(h * 0.37) };
  const p3 = { x: isSmall ? leftX : rightX, y: Math.round(h * 0.65) };
  const p4 = { x: isSmall ? rightX : Math.round(leftX + w * 0.03), y: Math.round(h * 0.93) };

  const routePath =
    w > 0 && h > 0
      ? [
          `M ${p1.x} ${p1.y}`,
          `C ${Math.round(w * 0.04)} ${Math.round(h * 0.19)}, ${Math.round(isSmall ? w * 0.95 : w * 0.16)} ${Math.round(h * 0.25)}, ${p2.x} ${p2.y}`,
          `C ${Math.round(isSmall ? w * 0.85 : w * 0.04)} ${Math.round(h * 0.49)}, ${Math.round(isSmall ? w * 0.05 : w * 0.96)} ${Math.round(h * 0.53)}, ${p3.x} ${p3.y}`,
          `C ${Math.round(isSmall ? w * 0.12 : w * 0.92)} ${Math.round(h * 0.78)}, ${Math.round(isSmall ? w * 0.92 : w * 0.06)} ${Math.round(h * 0.82)}, ${p4.x} ${p4.y}`,
        ].join(' ')
      : '';

  return (
    <div ref={containerRef} aria-hidden="true" className="pointer-events-none select-none absolute inset-0 -z-10 overflow-hidden">
      {/* 1. Subtle Topographic Contour Pattern */}
      <svg className="absolute inset-0 h-full w-full opacity-[0.045]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="vigo-topo-grid" width="320" height="320" patternUnits="userSpaceOnUse">
            <path
              d="M-20 80 C 60 20, 140 130, 220 70 C 270 35, 300 90, 340 60"
              fill="none"
              stroke="#2B7A7E"
              strokeWidth="1.2"
            />
            <path
              d="M-20 170 C 80 120, 160 220, 260 150 C 300 125, 320 170, 340 160"
              fill="none"
              stroke="#2B7A7E"
              strokeWidth="1"
            />
            <path
              d="M-20 265 C 70 230, 170 300, 250 245 C 295 215, 315 260, 340 250"
              fill="none"
              stroke="#1F5E62"
              strokeWidth="0.9"
            />
            <circle cx="96" cy="94" r="24" fill="none" stroke="#2B7A7E" strokeWidth="0.8" strokeDasharray="3 4" />
            <circle cx="240" cy="212" r="32" fill="none" stroke="#2B7A7E" strokeWidth="0.8" strokeDasharray="3 4" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#vigo-topo-grid)" />
      </svg>

      {/* 2. 1:1 Pixel-Matched Travel Route Trail (never squished, never cropped) */}
      {w > 0 && h > 0 && (
        <svg className="absolute inset-0 h-full w-full" width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none">
          <path
            id="vigo-journey-path"
            d={routePath}
            stroke="#2B7A7E"
            strokeOpacity="0.2"
            strokeWidth="2.5"
            strokeDasharray="8 10"
            strokeLinecap="round"
          />

          <circle cx={p1.x} cy={p1.y} r="5.5" fill="#85CED1" fillOpacity="0.75" />
          <circle cx={p2.x} cy={p2.y} r="5.5" fill="#2B7A7E" fillOpacity="0.35" />
          <circle cx={p3.x} cy={p3.y} r="5.5" fill="#85CED1" fillOpacity="0.75" />
          <circle cx={p4.x} cy={p4.y} r="5.5" fill="#2B7A7E" fillOpacity="0.35" />

          {!prefersReducedMotion && (
            <>
              <circle r="6.5" fill="#2B7A7E" fillOpacity="0.45">
                <animateMotion dur="22s" repeatCount="indefinite" path={routePath} />
              </circle>
              <circle r="14" fill="#85CED1" fillOpacity="0.22">
                <animateMotion dur="22s" repeatCount="indefinite" path={routePath} />
              </circle>
            </>
          )}
        </svg>
      )}
    </div>
  );
}
