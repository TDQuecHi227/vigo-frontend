import React, { useState, useEffect } from 'react';
import { formatDayDisplay } from '../utils/formatters';
import {
  ChevronDown,
  ChevronRight,
  Headphones,
  ChevronsLeft,
  ChevronsRight,
  Calendar,
  Compass,
  Wallet,
  Plus,
  Trash2,
} from 'lucide-react';
import type { ItineraryDay } from '../types/planner.types';

interface TripSidebarNavigationProps {
  days: ItineraryDay[];
  selectedDayId: string;
  onSelectDay: (dayId: string) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  estimatedBudget?: number;
  customLists?: Array<{ id: string; title: string }>;
  onAddNewList?: () => void;
  onDeleteCustomList?: (listId: string) => void;
  activeSection?: 'overview' | 'itinerary' | 'budget';
  onSectionChange?: (section: 'overview' | 'itinerary' | 'budget') => void;
}

export const TripSidebarNavigation: React.FC<TripSidebarNavigationProps> = ({
  days,
  selectedDayId,
  onSelectDay,
  isCollapsed,
  onToggleCollapse,
  customLists = [],
  onAddNewList,
  onDeleteCustomList,
  activeSection: externalActiveSection,
  onSectionChange,
}) => {
  const [internalActiveSection, setInternalActiveSection] = useState<'overview' | 'itinerary' | 'budget'>('overview');
  const activeSection = externalActiveSection !== undefined ? externalActiveSection : internalActiveSection;

  const setActiveSection = (section: 'overview' | 'itinerary' | 'budget') => {
    setInternalActiveSection(section);
    onSectionChange?.(section);
  };

  const [activeSubItem, setActiveSubItem] = useState<string>(selectedDayId || 'day-1');
  const [isOverviewOpen, setIsOverviewOpen] = useState(true);
  const [isItineraryOpen, setIsItineraryOpen] = useState(true);
  const [isBudgetOpen, setIsBudgetOpen] = useState(true);
  const [showExpandedContent, setShowExpandedContent] = useState(!isCollapsed);

  useEffect(() => {
    if (!selectedDayId) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        setActiveSubItem(selectedDayId);
      }
    });
    return () => {
      active = false;
    };
  }, [selectedDayId]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      if (activeSection === 'overview') {
        setIsOverviewOpen(true);
      } else if (activeSection === 'itinerary') {
        setIsItineraryOpen(true);
      } else if (activeSection === 'budget') {
        setIsBudgetOpen(true);
      }
    });
    return () => {
      active = false;
    };
  }, [activeSection]);

  useEffect(() => {
    if (!isCollapsed) {
      const timer = setTimeout(() => {
        setShowExpandedContent(true);
      }, 250);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => {
      setShowExpandedContent(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [isCollapsed]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <aside
      className={`bg-white border-r border-slate-200 flex flex-col justify-between h-full select-none shrink-0 overflow-hidden transition-[width] duration-350 ease-in-out ${isCollapsed ? 'w-14' : 'w-56 xl:w-60'
        }`}
    >
      {isCollapsed || !showExpandedContent ? (
        <div className="w-14 h-full flex flex-col justify-between items-center py-4 overflow-hidden animate-in fade-in duration-200">
          {/* Scrollable middle container */}
          <div
            className="flex-1 w-full overflow-y-auto flex flex-col items-center gap-3 py-2 no-scrollbar"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {/* Section 1: Khám phá */}
            <div className="flex flex-col items-center gap-1.5">
              <button
                onClick={() => {
                  setActiveSection('overview');
                  setActiveSubItem('community');
                  scrollToSection('explore-section');
                }}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${activeSection === 'overview'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                title="Khám phá"
              >
                <Compass className="h-4 w-4" />
              </button>

              {/* Sub-item dots for Section 1 */}
              <div className="flex flex-col items-center gap-1.5 py-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('overview');
                    setActiveSubItem('community');
                    scrollToSection('explore-section');
                  }}
                  className="p-1 cursor-pointer"
                  title="Khám phá cộng đồng"
                >
                  <div
                    className={`w-1.5 h-1.5 rounded-full transition-all ${activeSubItem === 'community'
                      ? 'bg-slate-900 scale-125'
                      : 'bg-slate-300 hover:bg-slate-500'
                      }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('overview');
                    setActiveSubItem('places');
                    scrollToSection('places-section');
                  }}
                  className="p-1 cursor-pointer"
                  title="Điểm đến đề xuất"
                >
                  <div
                    className={`w-1.5 h-1.5 rounded-full transition-all ${activeSubItem === 'places'
                      ? 'bg-slate-900 scale-125'
                      : 'bg-slate-300 hover:bg-slate-500'
                      }`}
                  />
                </button>
                {customLists.map((cl) => (
                  <button
                    key={cl.id}
                    type="button"
                    onClick={() => {
                      setActiveSection('overview');
                      setActiveSubItem(cl.id);
                      scrollToSection(`custom-list-${cl.id}`);
                    }}
                    className="p-1 cursor-pointer"
                    title={cl.title}
                  >
                    <div
                      className={`w-1.5 h-1.5 rounded-full transition-all ${activeSubItem === cl.id
                        ? 'bg-slate-900 scale-125'
                        : 'bg-slate-300 hover:bg-slate-500'
                        }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="w-4 h-px bg-slate-100 my-0.5" />

            {/* Section 2: Hành trình */}
            <div className="flex flex-col items-center gap-1.5">
              <button
                onClick={() => {
                  setActiveSection('itinerary');
                  setActiveSubItem(selectedDayId || days[0]?.id || 'day-1');
                  scrollToSection('itinerary-section');
                }}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${activeSection === 'itinerary'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                title="Hành trình"
              >
                <Calendar className="h-4 w-4" />
              </button>

              {/* Days circles */}
              <div className="flex flex-col items-center gap-1.5 py-1">
                {days.map((day, index) => {
                  const isSelected = activeSubItem === day.id;
                  const dayNum = day.date
                    ? new Date(day.date).getDate()
                    : (day.dayNumber || index + 1);
                  const dayLabel = formatDayDisplay(day.date, day.dayNumber || index + 1);

                  return (
                    <button
                      key={day.id}
                      onClick={() => {
                        setActiveSection('itinerary');
                        setActiveSubItem(day.id);
                        onSelectDay(day.id);
                        scrollToSection(`day-${day.id}`);
                      }}
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] transition-all cursor-pointer ${isSelected
                        ? 'bg-slate-900 text-white font-bold shadow-xs'
                        : 'bg-slate-100 border border-slate-200/60 text-slate-700 hover:bg-slate-200 hover:text-slate-900 font-medium'
                        }`}
                      title={dayLabel}
                    >
                      {dayNum}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="w-4 h-px bg-slate-100 my-0.5" />

            {/* Section 3: Ngân sách */}
            <div className="flex flex-col items-center gap-1.5">
              <button
                onClick={() => {
                  setActiveSection('budget');
                  setActiveSubItem('budget-detail');
                  scrollToSection('budget-section');
                }}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${activeSection === 'budget'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                title="Ngân sách"
              >
                <Wallet className="h-4 w-4" />
              </button>

              {/* Dot for budget detail */}
              <button
                type="button"
                onClick={() => {
                  setActiveSection('budget');
                  setActiveSubItem('budget-detail');
                  scrollToSection('budget-section');
                }}
                className="p-1 cursor-pointer"
                title="Chi tiết thu chi"
              >
                <div
                  className={`w-1.5 h-1.5 rounded-full transition-all ${activeSubItem === 'budget-detail'
                    ? 'bg-slate-900 scale-125'
                    : 'bg-slate-300 hover:bg-slate-500'
                    }`}
                />
              </button>
            </div>
          </div>

          {/* Bottom Area: Hỗ trợ & Mở rộng thanh bên */}
          <div className="pt-2 border-t border-slate-100 w-full flex flex-col items-center gap-1">
            <a
              href="#support"
              className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              title="Hỗ trợ 24/7"
            >
              <Headphones className="h-4 w-4" />
            </a>
            <button
              onClick={onToggleCollapse}
              className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              title="Mở rộng thanh bên"
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="w-56 xl:w-60 h-full flex flex-col justify-between overflow-hidden animate-in fade-in duration-200">
          <div
            className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-6"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {/* Section 1: Khám phá */}
            <div className="space-y-1.5">
              <div
                onClick={() => {
                  setActiveSection('overview');
                  setActiveSubItem('community');
                  scrollToSection('explore-section');
                  if (!isOverviewOpen) setIsOverviewOpen(true);
                }}
                className={`w-full flex items-center justify-between rounded-xl px-2.5 py-1.5 cursor-pointer transition-colors ${activeSection === 'overview'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-900'
                  }`}
              >
                <button
                  type="button"
                  className="flex-1 py-1 text-left font-bold text-[16px] tracking-tight cursor-pointer whitespace-nowrap"
                >
                  Khám phá
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsOverviewOpen(!isOverviewOpen);
                  }}
                  className={`p-1 rounded-lg cursor-pointer ${activeSection === 'overview' ? 'text-white' : 'text-slate-400'
                    }`}
                  title={isOverviewOpen ? 'Thu gọn Khám phá' : 'Mở rộng Khám phá'}
                  aria-label={isOverviewOpen ? 'Thu gọn Khám phá' : 'Mở rộng Khám phá'}
                >
                  {isOverviewOpen ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>
              </div>

              {isOverviewOpen && (
                <div className="pl-3 flex flex-col space-y-1 text-[14px]">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection('overview');
                      setActiveSubItem('community');
                      scrollToSection('explore-section');
                    }}
                    className={`py-1 text-left transition-colors cursor-pointer whitespace-nowrap ${activeSubItem === 'community'
                      ? 'font-bold text-slate-900'
                      : 'font-normal text-slate-500 hover:text-slate-800'
                      }`}
                  >
                    Khám phá cộng đồng
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection('overview');
                      setActiveSubItem('places');
                      scrollToSection('places-section');
                    }}
                    className={`py-1 text-left transition-colors cursor-pointer whitespace-nowrap ${activeSubItem === 'places'
                      ? 'font-bold text-slate-900'
                      : 'font-normal text-slate-500 hover:text-slate-800'
                      }`}
                  >
                    Điểm đến đề xuất
                  </button>
                  {customLists.map((cl) => (
                    <div
                      key={cl.id}
                      className="group/item flex items-center justify-between gap-1 pr-1"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSection('overview');
                          setActiveSubItem(cl.id);
                          scrollToSection(`custom-list-${cl.id}`);
                        }}
                        className={`flex-1 py-1 text-left transition-colors cursor-pointer truncate whitespace-nowrap ${activeSubItem === cl.id
                          ? 'font-bold text-slate-900'
                          : 'font-normal text-slate-500 hover:text-slate-800'
                          }`}
                      >
                        {cl.title}
                      </button>
                      {onDeleteCustomList && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteCustomList(cl.id);
                          }}
                          className="opacity-0 group-hover/item:opacity-100 p-0.5 text-slate-400 hover:text-red-500 rounded transition-all cursor-pointer shrink-0"
                          title={`Xóa ${cl.title}`}
                          aria-label={`Xóa ${cl.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  {onAddNewList && (
                    <button
                      type="button"
                      onClick={onAddNewList}
                      className="py-1 text-left text-[14px] font-semibold text-[#FF6500] hover:text-[#E55A00] flex items-center gap-1.5 cursor-pointer transition-colors pt-1 whitespace-nowrap"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Danh sách mới</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Section 2: Hành trình */}
            <div className="space-y-1.5">
              <div
                onClick={() => {
                  setActiveSection('itinerary');
                  setActiveSubItem(selectedDayId || days[0]?.id || 'day-1');
                  scrollToSection('itinerary-section');
                  if (!isItineraryOpen) setIsItineraryOpen(true);
                }}
                className={`w-full flex items-center justify-between rounded-xl px-2.5 py-1.5 cursor-pointer transition-colors ${activeSection === 'itinerary'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-900'
                  }`}
              >
                <button
                  type="button"
                  className="flex-1 py-1 text-left font-bold text-[16px] tracking-tight cursor-pointer whitespace-nowrap"
                >
                  Hành trình
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsItineraryOpen(!isItineraryOpen);
                  }}
                  className={`p-1 rounded-lg cursor-pointer ${activeSection === 'itinerary' ? 'text-white' : 'text-slate-400'
                    }`}
                  title={isItineraryOpen ? 'Thu gọn Hành trình' : 'Mở rộng Hành trình'}
                  aria-label={isItineraryOpen ? 'Thu gọn Hành trình' : 'Mở rộng Hành trình'}
                >
                  {isItineraryOpen ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>
              </div>

              {isItineraryOpen && (
                <div className="pl-2 flex flex-col space-y-1 text-[14px]">
                  {days.map((day, index) => {
                    const isSelected = activeSubItem === day.id;
                    const dayLabel = formatDayDisplay(day.date, day.dayNumber || index + 1);
                    return (
                      <button
                        key={day.id}
                        onClick={() => {
                          setActiveSection('itinerary');
                          setActiveSubItem(day.id);
                          onSelectDay(day.id);
                          scrollToSection(`day-${day.id}`);
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-xl text-left cursor-pointer transition-colors ${isSelected
                          ? 'font-bold text-slate-900 bg-slate-100'
                          : 'font-normal text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                          }`}
                      >
                        <span className="truncate whitespace-nowrap">{dayLabel}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Section 3: Ngân sách */}
            <div className="space-y-1.5">
              <div
                onClick={() => {
                  setActiveSection('budget');
                  setActiveSubItem('budget-detail');
                  scrollToSection('budget-section');
                  if (!isBudgetOpen) setIsBudgetOpen(true);
                }}
                className={`w-full flex items-center justify-between rounded-xl px-2.5 py-1.5 cursor-pointer transition-colors ${activeSection === 'budget'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-900'
                  }`}
              >
                <button
                  type="button"
                  className="flex-1 py-1 text-left font-bold text-[16px] tracking-tight cursor-pointer whitespace-nowrap"
                >
                  Ngân sách
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsBudgetOpen(!isBudgetOpen);
                  }}
                  className={`p-1 rounded-lg cursor-pointer ${activeSection === 'budget' ? 'text-white' : 'text-slate-400'
                    }`}
                  title={isBudgetOpen ? 'Thu gọn Ngân sách' : 'Mở rộng Ngân sách'}
                  aria-label={isBudgetOpen ? 'Thu gọn Ngân sách' : 'Mở rộng Ngân sách'}
                >
                  {isBudgetOpen ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>
              </div>

              {isBudgetOpen && (
                <div className="pl-3 flex flex-col space-y-1 text-[14px]">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection('budget');
                      setActiveSubItem('budget-detail');
                      scrollToSection('budget-section');
                    }}
                    className={`py-1 text-left cursor-pointer transition-colors whitespace-nowrap block ${activeSubItem === 'budget-detail'
                        ? 'font-bold text-[#FF6500]'
                        : 'font-normal text-slate-500 hover:text-slate-800'
                      }`}
                  >
                    Lập ngân sách →
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Area: Hỗ trợ & Ẩn thanh bên */}
          <div className="p-4 border-t border-slate-100 bg-white space-y-2">
            <a
              href="#support"
              className="flex items-center gap-2.5 text-slate-500 hover:text-slate-900 text-xs font-medium py-1 transition-colors cursor-pointer"
            >
              <Headphones className="h-4 w-4 text-slate-400" />
              <span className="whitespace-nowrap">Hỗ trợ 24/7</span>
            </a>
            <button
              onClick={onToggleCollapse}
              className="w-full flex items-center gap-2.5 text-slate-500 hover:text-slate-900 text-xs font-medium py-1 transition-colors text-left cursor-pointer"
            >
              <ChevronsLeft className="h-4 w-4 text-slate-400" />
              <span className="whitespace-nowrap">Ẩn thanh bên</span>
            </button>
          </div>
        </div>
      )}
    </aside>
  );
};

