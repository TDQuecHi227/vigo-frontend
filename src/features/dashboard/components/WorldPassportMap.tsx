import { MapPin, Globe, Compass, Award } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

export function WorldPassportMap() {
  const stamps = [
    { city: 'Đà Nẵng', tag: 'Cầu Rồng & Biển', date: '2026' },
    { city: 'Hà Giang', tag: 'Mã Pí Lèng', date: '2026' },
    { city: 'Phú Quốc', tag: 'Đảo Ngọc', date: '2027' },
  ];

  return (
    <div className="rounded-[24px] bg-white border border-[#E2E8F0] p-6 shadow-xs text-left space-y-5">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-[#FF6500]" />
            <h2 className="text-lg font-bold text-slate-900">
              Hộ Chiếu Khám Phá ViGo
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Dấu ấn các điểm đến bạn và đồng đội đã hoặc chuẩn bị chinh phục.
          </p>
        </div>

        <Badge variant="orange" icon={<Award className="h-3.5 w-3.5" />}>
          3 Điểm đến
        </Badge>
      </div>

      {/* Destination Stamp Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
        {stamps.map((stamp, idx) => (
          <div
            key={idx}
            className="group relative rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-4 hover:border-orange-400 hover:bg-orange-50/30 transition-all duration-200"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-xs text-orange-600">
                <MapPin className="h-4 w-4" />
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                {stamp.date}
              </span>
            </div>

            <div className="text-sm font-bold text-slate-900 group-hover:text-orange-600 transition-colors">
              {stamp.city}
            </div>
            <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
              <Compass className="h-3 w-3 text-slate-400" />
              {stamp.tag}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

