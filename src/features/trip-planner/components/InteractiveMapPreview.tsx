import React from 'react';
import { MapPin, Navigation, Layers, ZoomIn, ZoomOut, Compass } from 'lucide-react';
import type { ItineraryDay } from '../types/planner.types';

interface InteractiveMapPreviewProps {
  currentDay?: ItineraryDay;
}

export const InteractiveMapPreview: React.FC<InteractiveMapPreviewProps> = ({ currentDay }) => {
  const items = currentDay?.items || [];

  // Generate responsive spread positions for map markers
  const markerPositions = [
    { left: '20%', top: '25%' },
    { left: '55%', top: '20%' },
    { left: '75%', top: '60%' },
    { left: '35%', top: '70%' },
    { left: '60%', top: '45%' },
    { left: '80%', top: '30%' },
  ];

  return (
    <div className="flex-1 p-3 flex flex-col h-full bg-slate-50 relative overflow-hidden select-none">
      {/* Map Canvas Background Container */}
      <div className="flex-1 rounded-2xl bg-gradient-to-br from-slate-200 via-slate-100 to-sky-100 border border-slate-200 relative overflow-hidden flex flex-col justify-between p-4 shadow-inner">
        {/* Decorative Grid Lines / Coastal Map Texture */}
        <div className="absolute inset-0 opacity-20 pointer-events-none bg-[radial-gradient(#0f172a_1px,transparent_1px)] [background-size:24px_24px]" />

        {/* Ocean Coastline Decorative Shape */}
        <div className="absolute -right-10 top-0 bottom-0 w-1/3 bg-sky-200/50 rounded-l-full blur-2xl pointer-events-none" />

        {/* Top Info Badge */}
        <div className="bg-white/95 backdrop-blur-sm px-3.5 py-1.5 rounded-xl shadow-sm self-start text-[12px] font-bold text-slate-800 flex items-center gap-2 border border-slate-200/80 z-10">
          <MapPin className="h-4 w-4 text-[#FF6500]" />
          <span>
            Bản đồ lộ trình ({items.length} điểm {currentDay?.label || 'trong ngày'})
          </span>
        </div>

        {/* Dynamic Markers Canvas */}
        <div className="absolute inset-0 flex items-center justify-center p-8 pointer-events-none">
          {items.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white/90 backdrop-blur-sm border border-slate-200 text-center max-w-xs space-y-2 pointer-events-auto shadow-md">
              <Compass className="h-8 w-8 text-orange-500 mx-auto animate-spin" />
              <p className="text-xs font-bold text-slate-800">
                Chưa có địa điểm trong ngày này
              </p>
              <p className="text-[11px] text-slate-500">
                Thêm địa điểm vào lịch trình để hệ thống tự động ghim vị trí và kết nối tuyến đường.
              </p>
            </div>
          ) : (
            <div className="relative w-full h-full max-w-sm max-h-80">
              {/* Dynamic SVG Connecting Route Polyline */}
              {items.length > 1 && (
                <svg className="absolute inset-0 w-full h-full stroke-orange-400/80 stroke-2 pointer-events-none">
                  <path
                    d="M 60 70 Q 150 120 220 90 T 260 210"
                    fill="none"
                    stroke="#FF6500"
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                  />
                </svg>
              )}

              {/* Render real markers from backend items */}
              {items.map((item, idx) => {
                const pos = markerPositions[idx % markerPositions.length];
                return (
                  <div
                    key={item.id}
                    className="absolute pointer-events-auto group cursor-pointer"
                    style={{ left: pos.left, top: pos.top }}
                  >
                    <div className="relative flex flex-col items-center">
                      <span className="w-7 h-7 rounded-full bg-[#FF6500] text-white font-bold text-xs flex items-center justify-center shadow-lg ring-4 ring-orange-200/60 transform group-hover:scale-110 transition-transform">
                        {idx + 1}
                      </span>
                      <span className="bg-slate-900 text-white text-[10px] font-semibold px-2 py-0.5 rounded-md mt-1 shadow-md whitespace-nowrap max-w-[120px] truncate">
                        {item.title}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Map Floating Controls */}
        <div className="absolute right-4 top-4 flex flex-col gap-1.5 z-10">
          <button className="w-7 h-7 rounded-lg bg-white/90 hover:bg-white text-slate-700 shadow-sm border border-slate-200 flex items-center justify-center transition-all">
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button className="w-7 h-7 rounded-lg bg-white/90 hover:bg-white text-slate-700 shadow-sm border border-slate-200 flex items-center justify-center transition-all">
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button className="w-7 h-7 rounded-lg bg-white/90 hover:bg-white text-slate-700 shadow-sm border border-slate-200 flex items-center justify-center transition-all">
            <Layers className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Bottom Distance & Directions Bar */}
        <div className="bg-white/95 backdrop-blur-sm p-3 rounded-xl shadow-md text-[12px] text-slate-700 flex items-center justify-between border border-slate-200/80 z-10">
          <div className="flex items-center gap-2">
            <Navigation className="h-4 w-4 text-[#FF6500]" />
            <span className="font-semibold text-slate-800">
              {items.length > 0
                ? `${items.length} điểm đến đã sẵn sàng trên lộ trình`
                : 'Chưa có điểm dừng chân'}
            </span>
          </div>
          {items.length > 0 && (
            <button className="text-[#FF6500] font-bold hover:text-orange-700 hover:underline">
              Xem chỉ đường chi tiết
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
