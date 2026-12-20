import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { LocateFixed, Minus, Plus, X } from 'lucide-react';
import type { TripResponse } from '@/features/trip/types/trip.types';
import { formatDate } from '@/utils/formatters';
import { getTripTimeBucket } from '../utils/tripTimeBucket';
import {
  VIETNAM_MAP_BOUNDS,
  VIETNAM_PROVINCE_PATHS,
  projectVietnamCoord,
} from '../data/vietnamProvincesSvg';

export interface ProvinceMapPin {
  trip: TripResponse;
  trips: TripResponse[];
  coords: [number, number];
  isCompleted: boolean;
  label: string;
}

export interface JourneyVietnamMapProps {
  pins: ProvinceMapPin[];
}

const { VIEW_W, VIEW_H } = VIETNAM_MAP_BOUNDS;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3.4;
const ZOOM_STEP = 0.6;

const HOANG_SA_ISLANDS: ReadonlyArray<readonly [number, number]> = [
  [16.84, 112.34],
  [16.53, 111.61],
  [16.45, 111.71],
  [16.65, 112.73],
  [17.07, 111.49],
];

const TRUONG_SA_ISLANDS: ReadonlyArray<readonly [number, number]> = [
  [10.38, 114.36],
  [11.43, 114.33],
  [10.72, 114.84],
  [8.64, 111.92],
  [8.86, 112.25],
  [9.85, 114.52],
  [10.18, 113.84],
];

const [HS_LABEL_X, HS_LABEL_Y] = projectVietnamCoord(16.0, 112.15);
const [TS_LABEL_X, TS_LABEL_Y] = projectVietnamCoord(9.35, 113.3);
const [SEA_LABEL_X, SEA_LABEL_Y] = projectVietnamCoord(13.5, 112.1);

const PROVINCE_PASTEL_COLORS = [
  '#F9C8D9', // hồng phấn
  '#BAE0FB', // xanh dương nhạt
  '#F7EC9C', // vàng nhạt
  '#B7F0C8', // xanh mint
  '#FAD5A5', // cam đào
  '#DFCEF7', // tím lavender
  '#CEEF9F', // xanh cốm
  '#B4F0EC', // xanh ngọc nhạt
] as const;

const PROVINCE_COLOR_INDEX: Record<string, number> = {
  'Thành phố Hà Nội': 0,
  'Thành phố Huế': 7,
  'Tỉnh Quảng Ninh': 2,
  'Tỉnh Cao Bằng': 7,
  'Tỉnh Lạng Sơn': 3,
  'Tỉnh Lai Châu': 2,
  'Tỉnh Điện Biên': 1,
  'Tỉnh Sơn La': 0,
  'Tỉnh Thanh Hóa': 1,
  'Tỉnh Nghệ An': 5,
  'Tỉnh Hà Tĩnh': 3,
  'Tỉnh Tuyên Quang': 4,
  'Tỉnh Lào Cai': 3,
  'Tỉnh Thái Nguyên': 0,
  'Tỉnh Phú Thọ': 6,
  'Tỉnh Bắc Ninh': 5,
  'Tỉnh Hưng Yên': 1,
  'Thành phố Hải Phòng': 4,
  'Tỉnh Ninh Bình': 2,
  'Tỉnh Quảng Trị': 4,
  'Thành phố Đà Nẵng': 0,
  'Tỉnh Quảng Ngãi': 2,
  'Tỉnh Gia Lai': 1,
  'Tỉnh Đắk Lắk': 6,
  'Tỉnh Khánh Hòa': 0,
  'Tỉnh Lâm Đồng': 3,
  'Thành phố Hồ Chí Minh': 5,
  'Tỉnh Đồng Nai': 4,
  'Tỉnh Tây Ninh': 2,
  'Thành phố Cần Thơ': 6,
  'Tỉnh Vĩnh Long': 1,
  'Tỉnh Đồng Tháp': 0,
  'Tỉnh Cà Mau': 4,
  'Tỉnh An Giang': 3,
};

function normalizeForMatch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function JourneyVietnamMap({ pins }: JourneyVietnamMapProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [nowTs] = useState(() => Date.now());
  const containerRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const dragOriginRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const selectedPin = pins.find((p) => p.trip.id === selectedPinId) ?? null;

  useEffect(() => {
    if (!selectedPinId) return;

    dialogRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedPinId(null);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedPinId]);

  const clampPan = (nextX: number, nextY: number, currentZoom: number) => {
    const el = containerRef.current;
    if (!el || currentZoom <= 1) return { x: 0, y: 0 };
    const maxX = ((currentZoom - 1) * el.clientWidth) / 2;
    const maxY = ((currentZoom - 1) * el.clientHeight) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, nextX)),
      y: Math.max(-maxY, Math.min(maxY, nextY)),
    };
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();

      const delta = event.deltaY < 0 ? 0.3 : -0.3;
      setZoom((prev) => {
        const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((prev + delta).toFixed(2))));
        if (next <= 1) {
          setPan({ x: 0, y: 0 });
        } else {
          const maxX = ((next - 1) * el.clientWidth) / 2;
          const maxY = ((next - 1) * el.clientHeight) / 2;
          setPan((p) => ({
            x: Math.max(-maxX, Math.min(maxX, p.x)),
            y: Math.max(-maxY, Math.min(maxY, p.y)),
          }));
        }
        return next;
      });
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  const handleZoomIn = () => {
    setZoom((prev) => {
      const next = Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2)));
      setPan((p) => clampPan(p.x, p.y, next));
      return next;
    });
  };

  const handleZoomOut = () => {
    setZoom((prev) => {
      const next = Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2)));
      if (next <= 1) {
        setPan({ x: 0, y: 0 });
      } else {
        setPan((p) => clampPan(p.x, p.y, next));
      }
      return next;
    });
  };

  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    dragOriginRef.current = {
      x: event.clientX,
      y: event.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragOriginRef.current) return;
    const dx = event.clientX - dragOriginRef.current.x;
    const dy = event.clientY - dragOriginRef.current.y;
    setPan(clampPan(dragOriginRef.current.panX + dx, dragOriginRef.current.panY + dy, zoom));
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsDragging(false);
    dragOriginRef.current = null;
  };

  return (
    <div
      ref={containerRef}
      onClick={() => setSelectedPinId(null)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative w-full h-[272px] sm:h-[288px] mx-auto rounded-xl border border-border-subtle bg-gradient-to-b from-[#E1EEFC] to-[#D2E5FA] overflow-hidden select-none ${zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
        }`}
    >
      {/* Zoomable & Pannable Layer */}
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: 'center center',
        }}
        className={`relative h-full w-full ${isDragging ? '' : 'transition-transform duration-200 ease-out'
          }`}
      >
        <div
          style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }}
          className="relative mx-auto h-full max-w-full"
        >
        {/* Detailed 34-Province Vietnam SVG Map */}
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          aria-label="Bản đồ Việt Nam đánh dấu các tỉnh thành trong hành trình của bạn"
          className="h-full w-full pointer-events-none"
          fill="none"
        >
          <defs>
            <filter id="vigo-land-shadow" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#1E3A5F" floodOpacity="0.14" />
            </filter>
          </defs>

          {/* 34 Official Provinces & Coastal Islands */}
          <g filter="url(#vigo-land-shadow)">
            {VIETNAM_PROVINCE_PATHS.map((province, idx) => {
              const matchCandidates = [province.name, ...province.aliases].map(normalizeForMatch);
              const matchedPin = pins.find((p) => {
                const normPin = normalizeForMatch(p.label);
                const normDest = normalizeForMatch(p.trip.destination || '');
                return matchCandidates.some(
                  (candidate) =>
                    candidate.includes(normPin) ||
                    normPin.includes(candidate) ||
                    normDest.includes(candidate)
                );
              });

              const colorIdx =
                PROVINCE_COLOR_INDEX[province.name] ?? idx % PROVINCE_PASTEL_COLORS.length;
              const fill = PROVINCE_PASTEL_COLORS[colorIdx];
              const stroke = matchedPin
                ? matchedPin.isCompleted
                  ? '#007A70'
                  : '#D9363E'
                : '#64748B';
              const strokeOpacity = matchedPin ? 0.95 : 0.65;

              return (
                <path
                  key={province.name}
                  d={province.d}
                  fill={fill}
                  stroke={stroke}
                  strokeOpacity={strokeOpacity}
                  strokeWidth={matchedPin ? '1.25' : '0.65'}
                  strokeLinejoin="round"
                />
              );
            })}
          </g>

          {/* Province Names (show all 34 when zoomed >= 1.6x, or only pinned provinces at 1x) */}
          <g>
            {VIETNAM_PROVINCE_PATHS.filter((province) => {
              if (zoom >= 1.6) return true;
              const matchCandidates = [province.name, ...province.aliases].map(normalizeForMatch);
              return pins.some((p) => {
                const normPin = normalizeForMatch(p.label);
                const normDest = normalizeForMatch(p.trip.destination || '');
                return matchCandidates.some(
                  (candidate) =>
                    candidate.includes(normPin) ||
                    normPin.includes(candidate) ||
                    normDest.includes(candidate)
                );
              });
            }).map((province) => (
              <text
                key={`label-${province.name}`}
                x={province.labelPos[0]}
                y={province.labelPos[1]}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#1E293B"
                fontSize="4.4"
                fontWeight="700"
                paintOrder="stroke"
                stroke="#FFFFFF"
                strokeWidth="1.3"
                strokeOpacity="0.88"
                strokeLinejoin="round"
                fontFamily="'Source Sans 3', sans-serif"
              >
                {province.shortName}
              </text>
            ))}
          </g>

          {/* Hoang Sa Archipelago */}
          <g>
            {HOANG_SA_ISLANDS.map(([lat, lng], idx) => {
              const [x, y] = projectVietnamCoord(lat, lng);
              return (
                <circle
                  key={`hs-${idx}`}
                  cx={x}
                  cy={y}
                  r="2.1"
                  fill="#F9C8D9"
                  stroke="#64748B"
                  strokeWidth="0.9"
                />
              );
            })}
            <text
              x={HS_LABEL_X}
              y={HS_LABEL_Y}
              textAnchor="middle"
              fill="#3B5575"
              fontSize="9"
              fontWeight="600"
              fontStyle="italic"
              opacity="0.9"
            >
              Quần đảo Hoàng Sa
            </text>
          </g>

          {/* East Sea label */}
          <text
            x={SEA_LABEL_X}
            y={SEA_LABEL_Y}
            textAnchor="middle"
            fill="#3B6998"
            fontSize="10.5"
            fontWeight="700"
            letterSpacing="0.06em"
            opacity="0.65"
          >
            BIỂN ĐÔNG
          </text>

          {/* Truong Sa Archipelago */}
          <g>
            {TRUONG_SA_ISLANDS.map(([lat, lng], idx) => {
              const [x, y] = projectVietnamCoord(lat, lng);
              return (
                <circle
                  key={`ts-${idx}`}
                  cx={x}
                  cy={y}
                  r="2.1"
                  fill="#F9C8D9"
                  stroke="#64748B"
                  strokeWidth="0.9"
                />
              );
            })}
            <text
              x={TS_LABEL_X}
              y={TS_LABEL_Y}
              textAnchor="middle"
              fill="#3B5575"
              fontSize="9"
              fontWeight="600"
              fontStyle="italic"
              opacity="0.9"
            >
              Quần đảo Trường Sa
            </text>
          </g>
        </svg>

        {/* Numbered Teardrop Pins (Click to show name) */}
        {pins.map((pin, index) => {
          const [x, y] = projectVietnamCoord(pin.coords[0], pin.coords[1]);
          const leftPct = `${((x / VIEW_W) * 100).toFixed(2)}%`;
          const topPct = `${((y / VIEW_H) * 100).toFixed(2)}%`;
          const pinColor = pin.isCompleted ? '#00A699' : '#FF5A5F';
          const isSelected = selectedPinId === pin.trip.id;

          return (
            <div
              key={pin.trip.id}
              style={{
                left: leftPct,
                top: topPct,
                transform: `translate(-50%, -100%) scale(${(1 / zoom).toFixed(3)})`,
                transformOrigin: '50% 100%',
              }}
              className={`absolute ${isSelected ? 'z-30' : 'z-10'}`}
            >
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedPinId((prev) => (prev === pin.trip.id ? null : pin.trip.id));
                }}
                aria-label={`Xem địa điểm ${pin.label}`}
                aria-expanded={isSelected}
                className="block cursor-pointer drop-shadow-sm transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-full"
              >
                <svg
                  width="24"
                  height="30"
                  viewBox="0 0 28 36"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M14 1.5C7.1 1.5 1.5 7.1 1.5 14C1.5 22.8 14 34.5 14 34.5C14 34.5 26.5 22.8 26.5 14C26.5 7.1 20.9 1.5 14 1.5Z"
                    fill={pinColor}
                    stroke="#FFFFFF"
                    strokeWidth="2.8"
                    strokeLinejoin="round"
                  />
                  <text
                    x="14"
                    y="17.5"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="11.5"
                    fontWeight="800"
                    fontFamily="'Source Sans 3', sans-serif"
                  >
                    {index + 1}
                  </text>
                </svg>
              </button>
            </div>
          );
        })}
        </div>
      </div>

      {/* Selected Pin Related Trips Card (anchored at bottom so North Vietnam pins are never covered) */}
      {selectedPin && (
        <div
          ref={dialogRef}
          tabIndex={-1}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-label={`Chuyến đi tại ${selectedPin.label}`}
          className="absolute bottom-2.5 inset-x-2.5 z-40 rounded-xl border border-border-default bg-card/95 backdrop-blur-xs p-2.5 text-left shadow-lg focus:outline-none"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2">
            <div className="min-w-0 flex items-baseline gap-2">
              <div className="truncate text-xs font-extrabold text-ink-primary">
                {selectedPin.label}
              </div>
              <div className="shrink-0 text-[11px] font-medium text-ink-secondary tabular-nums">
                {selectedPin.trips.length} chuyến đi
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPinId(null)}
              aria-label="Đóng danh sách chuyến đi"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-ink-secondary hover:bg-surface hover:text-ink-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-2 max-h-[150px] overflow-y-auto vigo-thin-scrollbar space-y-1.5">
            {selectedPin.trips.map((t) => {
              const isTripCompleted = getTripTimeBucket(t, nowTs).status === 'completed';
              const dateLabel = formatDate(t.startDate);

              return (
                <Link
                  key={t.id}
                  to={`/trips/${t.id}`}
                  className="group flex items-start justify-between gap-2 rounded-lg border border-border-subtle bg-surface/60 px-2 py-1.5 transition-colors hover:border-primary/40 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold text-ink-primary group-hover:text-primary transition-colors">
                      {t.name}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                      {dateLabel && (
                        <span className="text-ink-secondary tabular-nums">{dateLabel}</span>
                      )}
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-semibold ${isTripCompleted
                            ? 'bg-secondary-soft text-secondary-hover'
                            : 'bg-primary-soft text-primary'
                          }`}
                      >
                        {isTripCompleted ? 'Đã đi' : 'Sắp tới'}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Zoom Controls */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute top-2.5 right-2.5 z-30 flex flex-col gap-1.5"
      >
        <button
          type="button"
          onClick={handleZoomIn}
          disabled={zoom >= MAX_ZOOM}
          aria-label="Phóng to bản đồ"
          title="Phóng to"
          className="inline-flex size-10 items-center justify-center rounded-lg border border-border-default bg-card/95 text-ink-primary shadow-xs hover:bg-surface disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          disabled={zoom <= MIN_ZOOM}
          aria-label="Thu nhỏ bản đồ"
          title="Thu nhỏ"
          className="inline-flex size-10 items-center justify-center rounded-lg border border-border-default bg-card/95 text-ink-primary shadow-xs hover:bg-surface disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        {zoom > 1 && (
          <button
            type="button"
            onClick={handleReset}
            aria-label="Xem toàn cảnh Việt Nam"
            title="Về toàn cảnh"
            className="inline-flex size-10 items-center justify-center rounded-lg border border-border-default bg-card/95 text-ink-primary shadow-xs hover:bg-surface cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Legend */}
      <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-20 inline-flex items-center gap-3 rounded-full border border-border-default bg-card/95 px-2.5 py-1 text-[11px] font-semibold text-ink-primary shadow-xs backdrop-blur-2xs">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
          Sắp tới
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-secondary" aria-hidden="true" />
          Đã đi
        </span>
      </div>
    </div>
  );
}
