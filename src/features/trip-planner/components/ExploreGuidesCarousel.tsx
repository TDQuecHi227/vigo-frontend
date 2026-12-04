import React, { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_COMMUNITY_GUIDES,
  type CommunityGuideItem,
} from '../data/exploreGuidesMock';

export type { CommunityGuideItem };
export { DEFAULT_COMMUNITY_GUIDES };

interface ExploreGuidesCarouselProps {
  guides?: CommunityGuideItem[];
  onAddNewList?: () => void;
  onDeleteCustomList?: (listId: string) => void;
  onViewAll?: () => void;
  customLists?: Array<{ id: string; title: string }>;
}

export const ExploreGuidesCarousel: React.FC<ExploreGuidesCarouselProps> = ({
  guides = DEFAULT_COMMUNITY_GUIDES,
  onAddNewList,
  onDeleteCustomList,
  onViewAll,
  customLists = [],
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(true);

  const handleScroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const offset = direction === 'left' ? -280 : 280;
      scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-4 pb-2 select-none" id="explore-section">
      {/* 1. Header: Chevron + Khám phá + Nút Xem tất cả */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 text-left cursor-pointer group"
        >
          {isOpen ? (
            <ChevronDown className="h-5 w-5 text-slate-800 transition-transform" />
          ) : (
            <ChevronRight className="h-5 w-5 text-slate-800 transition-transform" />
          )}
          <h2 className="text-[20px] font-extrabold tracking-tight text-slate-900 group-hover:text-slate-700">
            Khám phá
          </h2>
        </button>

        <button
          type="button"
          onClick={onViewAll}
          className="bg-deep-teal hover:bg-deep-teal-hover text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-sm cursor-pointer transition-all active:scale-95"
        >
          Xem tất cả
        </button>
      </div>

      {/* 2. Collapsible Explore Content */}
      {isOpen && (
        <div className="space-y-6 pt-1">
          {/* Section: Khám phá cộng đồng */}
          <div className="space-y-3" id="community-guides-section">
            <div className="relative group/carousel">
              {/* Left Arrow Button */}
              <button
                type="button"
                onClick={() => handleScroll('left')}
                className="absolute -left-3 top-[38%] -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 hover:bg-white text-slate-700 shadow-md border border-slate-200/80 flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95"
                title="Trước"
                aria-label="Xem trước"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {/* Cards Carousel */}
              <div
                ref={scrollRef}
                className="flex gap-4 overflow-x-auto no-scrollbar scroll-smooth py-1"
              >
                {guides.map((guide) => (
                  <div
                    key={guide.id}
                    className="w-[230px] sm:w-[250px] group/card flex flex-col justify-between cursor-pointer shrink-0 transition-all"
                  >
                    <div className="space-y-2">
                      <div className="overflow-hidden rounded-2xl aspect-[16/10] bg-slate-100">
                        <img
                          src={guide.coverImage}
                          alt={guide.title}
                          className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-300"
                          loading="lazy"
                        />
                      </div>

                      <h3 className="text-[13px] font-bold text-slate-900 group-hover/card:text-deep-teal transition-colors leading-snug line-clamp-2">
                        {guide.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 line-clamp-1 leading-relaxed">
                        {guide.subtitle}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-2.5 mt-2 border-t border-slate-100 text-[11px] text-slate-600 font-medium">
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
                      <span className="truncate">{guide.author}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Right Arrow Button */}
              <button
                type="button"
                onClick={() => handleScroll('right')}
                className="absolute -right-3 top-[38%] -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 hover:bg-white text-slate-700 shadow-md border border-slate-200/80 flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95"
                title="Tiếp"
                aria-label="Xem tiếp"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Bottom Button: + Danh sách mới */}
            {onAddNewList && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onAddNewList}
                  className="bg-deep-teal hover:bg-deep-teal-hover text-white font-bold text-xs px-4 py-2 rounded-2xl flex items-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Danh sách mới</span>
                </button>
              </div>
            )}
          </div>

          {/* Section: Custom lists if any */}
          {customLists && customLists.length > 0 && (
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Danh sách tùy chỉnh của bạn
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {customLists.map((cl) => (
                  <div
                    key={cl.id}
                    id={`custom-list-${cl.id}`}
                    className="p-3 rounded-2xl bg-white border border-slate-200 flex items-center justify-between group hover:border-slate-300 transition-colors"
                  >
                    <span className="text-xs font-bold text-slate-800">{cl.title}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-400">0 địa điểm</span>
                      {onDeleteCustomList && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomList(cl.id)}
                          className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          title={`Xóa ${cl.title}`}
                          aria-label={`Xóa ${cl.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
