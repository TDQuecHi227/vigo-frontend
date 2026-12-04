import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Search, MapPin, ExternalLink } from 'lucide-react';
import type { DestinationResult } from '@/features/place/types/place.types';
import type { CommunityGuideItem } from './ExploreGuidesCarousel';

interface ViewAllGuidesModalProps {
  isOpen: boolean;
  onClose: () => void;
  guides: CommunityGuideItem[];
  destinations?: DestinationResult[];
  onSelectGuide?: (guide: CommunityGuideItem) => void;
  onSelectDestination?: (dest: DestinationResult) => void;
}

export const ViewAllGuidesModal: React.FC<ViewAllGuidesModalProps> = ({
  isOpen,
  onClose,
  guides,
  destinations = [],
  onSelectDestination,
}) => {
  const [activeTab, setActiveTab] = useState<'guides' | 'destinations'>('guides');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredGuides = guides.filter(
    (g) =>
      g.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.author.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredDestinations = destinations.filter(
    (d) =>
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Khám phá cẩm nang & Điểm đến"
      description="Xem tất cả cẩm nang du lịch từ cộng đồng ViGo và danh sách điểm đến đề xuất từ máy chủ."
      maxWidth="xl"
    >
      <div className="space-y-4 pt-2">
        {/* Search bar & Tabs */}
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative flex-1 w-full">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <Input
              type="text"
              placeholder="Tìm kiếm cẩm nang, tác giả, địa danh..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 text-xs"
            />
          </div>

          <div className="flex p-1 bg-slate-100 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('guides')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'guides'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Cẩm nang ({filteredGuides.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('destinations')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'destinations'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Điểm đến ({filteredDestinations.length})
            </button>
          </div>
        </div>

        {/* Content list */}
        <div className="max-h-[60vh] overflow-y-auto no-scrollbar space-y-3 pr-1">
          {activeTab === 'guides' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredGuides.map((guide) => (
                <div
                  key={guide.id}
                  className="group flex flex-col justify-between p-3 rounded-2xl border border-slate-200/80 hover:border-aqua-splash hover:shadow-md transition-all bg-white"
                >
                  <div className="space-y-2">
                    <img
                      src={guide.coverImage}
                      alt={guide.title}
                      className="w-full h-36 rounded-xl object-cover"
                    />
                    <h4 className="text-xs font-bold text-slate-900 group-hover:text-deep-teal transition-colors leading-snug line-clamp-2">
                      {guide.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 line-clamp-2">
                      {guide.subtitle}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100 mt-2">
                    {guide.authorAvatar ? (
                      <img
                        src={guide.authorAvatar}
                        alt={guide.author}
                        className="w-5 h-5 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[10px] font-bold">
                        {guide.authorInitial || guide.author.charAt(0)}
                      </div>
                    )}
                    <span className="text-[11px] font-medium text-slate-600 truncate">
                      {guide.author}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredDestinations.map((dest, idx) => (
                <div
                  key={dest.externalPlaceId || `${dest.name}-${idx}`}
                  onClick={() => {
                    onSelectDestination?.(dest);
                    onClose();
                  }}
                  className="group flex flex-col justify-between p-3.5 rounded-2xl border border-slate-200/80 hover:border-aqua-splash hover:shadow-md transition-all bg-white cursor-pointer"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="w-6 h-6 rounded-lg bg-aqua-mist text-deep-teal flex items-center justify-center font-bold text-xs">
                        <MapPin className="h-3.5 w-3.5" />
                      </span>
                      <span className="text-[10px] font-semibold text-deep-teal-hover bg-aqua-mist px-2 py-0.5 rounded-full">
                        Gợi ý máy chủ
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-slate-900 group-hover:text-deep-teal transition-colors line-clamp-1">
                      {dest.name}
                    </h4>
                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                      {dest.address}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-deep-teal font-semibold mt-2">
                    <span>Xem vị trí</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </Modal>
  );
};
