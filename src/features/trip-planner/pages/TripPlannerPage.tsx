import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useTripById } from '@/features/trip/hooks/useTrips';
import { itineraryApi } from '../api/itineraryApi';
import { placeApi } from '@/features/place/api/placeApi';
import { useDebounce } from '@/hooks/useDebounce';
import type { DestinationResult } from '@/features/place/types/place.types';
import type {
  ItineraryDay,
  ItineraryItemResponse,
  VotingCardData,
  PlaceSearchResult,
  CreateItineraryItemRequest,
} from '../types/planner.types';
import { TripPlannerHeader } from '../components/TripPlannerHeader';
import { TripSidebarNavigation } from '../components/TripSidebarNavigation';
import { ExploreGuidesCarousel } from '../components/ExploreGuidesCarousel';
import { TimelineDaySection } from '../components/TimelineDaySection';
import { CollaborationRightPanel } from '../components/CollaborationRightPanel';
import { AddItineraryItemModal } from '../components/AddItineraryItemModal';
import { CreatePollModal } from '../components/CreatePollModal';
import { CreateCustomListModal } from '../components/CreateCustomListModal';
import { ViewAllGuidesModal } from '../components/ViewAllGuidesModal';
import { EditCostModal } from '../components/EditCostModal';
import type { SelectedPlaceData } from '../components/PlaceSearchDropdown';
import { DEFAULT_COMMUNITY_GUIDES } from '../data/exploreGuidesMock';
import { formatDayDisplay, formatTripDateRangeShort } from '../utils/formatters';
import { toast } from 'sonner';
import {
  Calendar,
  Search,
  Loader2,
  Wallet,
  MapPin,
  X,
} from 'lucide-react';

export default function TripPlannerPage() {
  const { tripId = '' } = useParams<{ tripId: string }>();
  const { data: trip, isLoading: isTripLoading } = useTripById(tripId);

  // States
  const [days, setDays] = useState<ItineraryDay[]>([]);
  const [selectedDayId, setSelectedDayId] = useState<string>('');
  const [modalTargetDayId, setModalTargetDayId] = useState<string>('');
  const [destinations, setDestinations] = useState<DestinationResult[]>([]);
  const [votingCards, setVotingCards] = useState<VotingCardData[]>([]);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [viewMode, setViewMode] = useState<'photo' | 'list'>('list');
  const [isItineraryLoading, setIsItineraryLoading] = useState(true);
  const [customLists, setCustomLists] = useState<Array<{ id: string; title: string }>>([]);
  const [collapsedDays, setCollapsedDays] = useState<Record<string, boolean>>({});
  const [editingCostItem, setEditingCostItem] = useState<ItineraryItemResponse | null>(null);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isPollModalOpen, setIsPollModalOpen] = useState(false);
  const [isCreateListModalOpen, setIsCreateListModalOpen] = useState(false);
  const [isViewAllModalOpen, setIsViewAllModalOpen] = useState(false);
  const [pollTargetPlace, setPollTargetPlace] = useState<{ name: string; image?: string }>({
    name: '',
  });

  // Global Real BE Place Search Bar States
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const debouncedGlobalQuery = useDebounce(globalSearchQuery, 300);
  const [globalSearchResults, setGlobalSearchResults] = useState<any[]>([]);
  const [isGlobalSearching, setIsGlobalSearching] = useState(false);
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false);
  const globalSearchRef = useRef<HTMLDivElement>(null);

  // Live Place Search from BE via Geoapify and Destinations endpoints
  useEffect(() => {
    if (!debouncedGlobalQuery.trim()) {
      setGlobalSearchResults([]);
      setIsGlobalSearching(false);
      return;
    }

    let active = true;
    setIsGlobalSearching(true);

    const destName = (trip?.destination || '').toLowerCase();
    let defaultLat = 11.9404;
    let defaultLon = 108.4583;
    if (destName.includes('nẵng') || destName.includes('nang')) {
      defaultLat = 16.0544;
      defaultLon = 108.2022;
    } else if (destName.includes('hà nội') || destName.includes('noi')) {
      defaultLat = 21.0285;
      defaultLon = 105.8542;
    } else if (destName.includes('minh') || destName.includes('gòn')) {
      defaultLat = 10.8231;
      defaultLon = 106.6297;
    }

    const searchParams = {
      q: debouncedGlobalQuery.trim(),
      latitude: destinations[0]?.latitude || defaultLat,
      longitude: destinations[0]?.longitude || defaultLon,
      radiusMeters: 20000,
      limit: 12,
    };

    placeApi
      .searchPlaces(searchParams)
      .then((places) => {
        if (!active) return;
        const mapped = (places || []).map((p) => ({
          id: p.externalPlaceId,
          name: p.name,
          address: p.address || 'Địa danh du lịch',
          categoryLabel: p.categories?.[0] || 'Địa điểm',
        }));
        setGlobalSearchResults(mapped);
      })
      .catch(() => {
        if (active) setGlobalSearchResults([]);
      })
      .finally(() => {
        if (active) setIsGlobalSearching(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedGlobalQuery, destinations]);

  // Click outside to close global search
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (globalSearchRef.current && !globalSearchRef.current.contains(e.target as Node)) {
        setIsGlobalSearchOpen(false);
      }
    };
    if (isGlobalSearchOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isGlobalSearchOpen]);

  // Fetch real itinerary from backend
  useEffect(() => {
    if (!tripId) return;

    let active = true;
    setIsItineraryLoading(true);

    itineraryApi
      .getItinerary(tripId)
      .then((res) => {
        if (!active) return;
        if (res && res.days && res.days.length > 0) {
          const mappedDays: ItineraryDay[] = res.days.map((d, index) => ({
            ...d,
            dayNumber: d.dayNumber ?? (index + 1),
            label: formatDayDisplay(d.date, d.dayNumber || index + 1),
          }));
          setDays(mappedDays);
          setSelectedDayId(mappedDays[0].id);
          setModalTargetDayId(mappedDays[0].id);
        } else {
          setDays([]);
        }
      })
      .catch((err) => {
        if (active) {
          toast.error('Không thể tải lịch trình từ máy chủ');
          console.error(err);
        }
      })
      .finally(() => {
        if (active) setIsItineraryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tripId]);

  // Fetch destinations from backend for the exploration section
  useEffect(() => {
    let active = true;
    const destQuery = trip?.destination || 'Vietnam';

    placeApi
      .getDestinations(destQuery)
      .then((res) => {
        if (active && res) {
          setDestinations(res);
        }
      })
      .catch(() => {
        // Handled silently
      });

    return () => {
      active = false;
    };
  }, [trip?.destination]);

  const currentDay = days.find((d) => d.id === selectedDayId) || days[0];
  const activeTargetDay =
    days.find((d) => d.id === (modalTargetDayId || selectedDayId)) || currentDay;

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [activeSection, setActiveSection] = useState<'overview' | 'itinerary' | 'budget'>('overview');
  const isTickingRef = useRef(false);

  // Synchronize active major section and selected day as user scrolls the center workspace
  const handleScroll = () => {
    if (isTickingRef.current) return;
    isTickingRef.current = true;

    requestAnimationFrame(() => {
      isTickingRef.current = false;
      const container = scrollContainerRef.current;
      if (!container) return;

      const scrollTop = container.scrollTop;
      const scrollHeight = container.scrollHeight;
      const clientHeight = container.clientHeight;

      // Check if user scrolled to bottom
      if (scrollTop + clientHeight >= scrollHeight - 60) {
        setActiveSection('budget');
        return;
      }

      const containerRect = container.getBoundingClientRect();
      const containerTop = containerRect.top;
      const offsetThreshold = 140;

      const budgetEl = document.getElementById('budget-section');
      const itineraryEl = document.getElementById('itinerary-section');

      const budgetTop = budgetEl ? budgetEl.getBoundingClientRect().top - containerTop : Infinity;
      const itineraryTop = itineraryEl ? itineraryEl.getBoundingClientRect().top - containerTop : Infinity;

      if (budgetTop <= offsetThreshold) {
        setActiveSection('budget');
      } else if (itineraryTop <= offsetThreshold) {
        setActiveSection('itinerary');

        // Check which day is currently active in viewport
        const dayElements = container.querySelectorAll('.day-container');
        let currentDayId: string | null = null;
        dayElements.forEach((el) => {
          const top = el.getBoundingClientRect().top - containerTop;
          if (top <= 200) {
            const dayId = el.getAttribute('data-day-id');
            if (dayId) currentDayId = dayId;
          }
        });
        if (currentDayId && currentDayId !== selectedDayId) {
          setSelectedDayId(currentDayId);
        }
      } else {
        setActiveSection('overview');
      }
    });
  };

  // Handlers for Add Item (calls backend POST /itinerary/days/{dayId}/items)
  const handleAddItem = async (data: CreateItineraryItemRequest, dayId?: string) => {
    const targetDayId = dayId || modalTargetDayId || selectedDayId || days[0]?.id;
    if (!targetDayId) {
      toast.error('Vui lòng chọn ngày trước khi thêm hoạt động');
      return;
    }

    try {
      const newItem = await itineraryApi.createItem(tripId, targetDayId, data);
      setDays((prevDays) =>
        prevDays.map((d) => {
          if (d.id === targetDayId) {
            const updatedItems = [...(d.items || []), newItem];
            return { ...d, items: updatedItems };
          }
          return d;
        })
      );
      setIsAddModalOpen(false);
      toast.success('Đã thêm hoạt động vào lịch trình!', {
        description: `${data.title} (${data.startTime} - ${data.endTime})`,
      });
    } catch (err) {
      toast.error('Không thể thêm hoạt động. Vui lòng kiểm tra lại khung giờ.');
      console.error(err);
    }
  };

  // Attach Place to an existing activity (that had no place)
  const handleAttachPlaceToItem = (itemId: string, place: SelectedPlaceData) => {
    setDays((prevDays) =>
      prevDays.map((d) => ({
        ...d,
        items: (d.items || []).map((it) => {
          if (it.id === itemId) {
            return {
              ...it,
              title: place.title || it.title,
              address: place.address,
              imageUrl: place.imageUrl || it.imageUrl,
              costVND: place.costVND || it.costVND,
              category: place.category || it.category,
            };
          }
          return it;
        }),
      }))
    );
    toast.success(`Đã gắn địa điểm "${place.title}" vào hoạt động!`);
  };

  // Handle dropping a place into Smart Dropzone to open vote
  const handleDropPlaceToVoting = (data: any) => {
    const placeTitle = data.title || data.name || 'Địa điểm đề xuất';
    const newCard: VotingCardData = {
      id: `vote-${Date.now()}`,
      placeName: placeTitle,
      proposerName: 'Bạn',
      proposedAgo: 'Vừa xong',
      imageUrl:
        data.imageUrl ||
        'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80',
      status: 'VOTING',
      agreeCount: 1,
      passCount: 0,
      totalMembers: 4,
      voters: [{ name: 'Bạn', choice: 'AGREE', color: 'bg-emerald-500' }],
      note: data.address || data.category || '',
      targetDayLabel: data.dayLabel || currentDay?.label,
      startTime: data.startTime || '19:00',
      endTime: data.endTime || '21:00',
    };

    setVotingCards((prev) => [newCard, ...prev]);
    toast.success(`Đã đưa "${placeTitle}" vào danh sách bình chọn nhóm!`, {
      description: 'Thành viên có thể xem và bỏ phiếu ở cột Thảo luận bên phải.',
    });
  };

  // Delete Item
  const handleDeleteItem = (itemId: string) => {
    setDays((prevDays) =>
      prevDays.map((d) => ({
        ...d,
        items: d.items.filter((it) => it.id !== itemId),
      }))
    );
    toast.info('Đã xóa hoạt động khỏi lịch trình');
  };

  // Delete Custom List in Explore
  const handleDeleteCustomList = (listId: string) => {
    setCustomLists((prev) => prev.filter((l) => l.id !== listId));
    toast.info('Đã xóa danh sách tùy chỉnh');
  };

  // Commit consensus voting card into itinerary via backend API
  const handleCommitVotingCard = async (card: VotingCardData) => {
    if (!currentDay) return;

    try {
      const newItem = await itineraryApi.createItem(tripId, currentDay.id, {
        title: card.placeName,
        startTime: card.startTime || '19:00',
        endTime: card.endTime || '21:00',
        note: card.note,
      });

      setDays((prevDays) =>
        prevDays.map((d) => {
          if (d.id === currentDay.id) {
            return {
              ...d,
              items: [
                ...(d.items || []),
                {
                  ...newItem,
                  category: 'Từ bình chọn nhóm',
                  voteConsensus: `Đã thống nhất ${card.agreeCount}/${card.totalMembers} thành viên`,
                },
              ],
            };
          }
          return d;
        })
      );

      // Remove from active voting cards
      setVotingCards((prev) => prev.filter((v) => v.id !== card.id));

      toast.success('Đã chuyển phương án bình chọn vào lịch trình máy chủ!', {
        description: `${card.placeName} đã được lưu thành công.`,
      });
    } catch {
      toast.error('Lỗi khi lưu phương án vào máy chủ.');
    }
  };

  // Open poll modal
  const handleOpenPoll = (place?: PlaceSearchResult, dayId?: string) => {
    if (place) {
      setPollTargetPlace({ name: place.name, image: undefined });
    } else {
      setPollTargetPlace({ name: '', image: undefined });
    }
    if (dayId) {
      setModalTargetDayId(dayId);
    }
    setIsPollModalOpen(true);
  };

  if (isTripLoading || isItineraryLoading) {
    return (
      <div className="h-screen w-full grid place-items-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-3 text-slate-500 text-sm">
          <Loader2 className="h-8 w-8 text-[#FF6500] animate-spin" />
          <p className="font-semibold">Đang tải lịch trình từ máy chủ ViGo...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1920px] mx-auto h-screen flex flex-col bg-[#F8FAFC] text-slate-800 antialiased overflow-hidden selection:bg-orange-100 selection:text-orange-900">
      {/* 1. Master Workspace Header */}
      <TripPlannerHeader
        tripId={tripId}
        tripName={trip?.name || 'Hành trình ViGo'}
        startDate={trip?.startDate}
        endDate={trip?.endDate}
        onUpdateName={(newName) => {
          if (trip) trip.name = newName;
        }}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {/* 2. 3-Column Layout Container */}
      <div className="flex-1 grid grid-cols-12 overflow-hidden h-[calc(100vh-3.5rem)]">
        {/* Left Area: Sub-Navigation Rail + Center Canvas (Cols 1 & 2) */}
        <div className="col-span-12 lg:col-span-8 xl:col-span-7 flex h-full border-r border-slate-200 overflow-hidden bg-white">
          {/* CỘT 1: Navigation Sidebar */}
          <TripSidebarNavigation
            days={days}
            selectedDayId={selectedDayId}
            onSelectDay={setSelectedDayId}
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            estimatedBudget={trip?.estimatedBudget}
            customLists={customLists}
            onAddNewList={() => setIsCreateListModalOpen(true)}
            onDeleteCustomList={handleDeleteCustomList}
            activeSection={activeSection}
            onSectionChange={setActiveSection}
          />

          {/* CỘT 2: Main Workspace Canvas */}
          <section className="flex-1 bg-white flex flex-col h-full overflow-hidden">
            {/* Global Quick Search Bar */}
            <div ref={globalSearchRef} className="p-4 border-b border-slate-100 space-y-2 shrink-0 bg-white relative z-30">
              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={globalSearchQuery}
                  onChange={(e) => {
                    setGlobalSearchQuery(e.target.value);
                    setIsGlobalSearchOpen(true);
                  }}
                  onFocus={() => setIsGlobalSearchOpen(true)}
                  placeholder="Tìm kiếm địa điểm, món ngon, hoạt động du lịch từ máy chủ..."
                  className="w-full pl-9 pr-9 py-2 text-[13px] bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                />

                {isGlobalSearching && (
                  <Loader2 className="h-4 w-4 text-orange-500 animate-spin absolute right-3 top-3" />
                )}

                {globalSearchQuery && !isGlobalSearching && (
                  <button
                    type="button"
                    onClick={() => {
                      setGlobalSearchQuery('');
                      setGlobalSearchResults([]);
                    }}
                    className="p-1 text-slate-400 hover:text-slate-600 transition-colors absolute right-2.5 top-2.5 cursor-pointer"
                    title="Xóa tìm kiếm"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Floating Dropdown from BE */}
              {isGlobalSearchOpen && globalSearchQuery.trim() && (
                <div className="absolute left-4 right-4 top-full mt-1 bg-white border border-slate-200 rounded-2xl shadow-xl p-2 max-h-80 overflow-y-auto no-scrollbar space-y-1 animate-in fade-in duration-150">
                  {isGlobalSearching ? (
                    <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin text-[#FF6500]" />
                      <span>Đang tìm kiếm máy chủ ViGo...</span>
                    </div>
                  ) : globalSearchResults.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400">
                      Không tìm thấy địa điểm nào cho "{globalSearchQuery}"
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1 flex items-center justify-between">
                        <span>Kết quả tìm kiếm máy chủ ({globalSearchResults.length})</span>
                        <span className="text-[10px] text-orange-600 font-medium lowercase">Kéo thả vào dropzone để vote</span>
                      </div>
                      {globalSearchResults.map((place) => (
                        <div
                          key={place.id}
                          draggable={true}
                          onDragStart={(e) => {
                            const payload = {
                              title: place.name,
                              name: place.name,
                              address: place.address,
                              category: place.categoryLabel,
                            };
                            e.dataTransfer.setData('application/json', JSON.stringify(payload));
                            e.dataTransfer.setData('text/plain', place.name);
                            e.dataTransfer.effectAllowed = 'copyMove';
                          }}
                          onClick={() => {
                            setIsGlobalSearchOpen(false);
                            handleOpenPoll({ name: place.name, address: place.address } as any);
                          }}
                          className="p-2.5 hover:bg-slate-50 active:bg-orange-50/60 rounded-xl transition-all flex items-center justify-between gap-3 group cursor-grab active:cursor-grabbing border border-transparent hover:border-slate-200"
                          title="Kéo thả vào Smart Dropzone để mở vote • Bấm để tạo bình chọn"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#FF6500] shrink-0">
                              <MapPin className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-[13px] font-bold text-slate-900 group-hover:text-[#FF6500] transition-colors truncate">
                                {place.name}
                              </h4>
                              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                {place.address}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Scrollable Work Area */}
            <div
              ref={scrollContainerRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-6"
            >
              {/* BẢNG Ý TƯỞNG (EXPLORE DESTINATIONS FROM API) */}
              <ExploreGuidesCarousel
                destinations={destinations}
                customLists={customLists}
                onAddNewList={() => setIsCreateListModalOpen(true)}
                onDeleteCustomList={handleDeleteCustomList}
                onViewAll={() => setIsViewAllModalOpen(true)}
                onSelectDestination={(dest) => {
                  toast.info(`Điểm đến: ${dest.name}`, {
                    description: dest.address,
                  });
                }}
              />

              {/* LỊCH TRÌNH CHI TIẾT (ITINERARY TIMELINE) */}
              <div className="space-y-6 pt-2 scroll-mt-4" id="itinerary-section">
                {/* Itinerary Header */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <h2 className="text-[24px] font-extrabold text-slate-900 tracking-tight">
                    Lịch trình
                  </h2>

                  <div className="flex items-center gap-1.5 bg-slate-100/90 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-xl border border-slate-200/60 shadow-2xs">
                    <Calendar className="h-3.5 w-3.5 text-slate-500" />
                    <span>{formatTripDateRangeShort(trip?.startDate, trip?.endDate, days)}</span>
                  </div>
                </div>

                {/* Danh sách các ngày tuần tự liên tục (Continuous Days with Teal Bullets Timeline) */}
                <div className="space-y-10">
                  {days.map((day, dayIndex) => (
                    <TimelineDaySection
                      key={day.id}
                      day={day}
                      dayIndex={dayIndex}
                      isCollapsed={!!collapsedDays[day.id]}
                      onToggleCollapse={() =>
                        setCollapsedDays((prev) => ({
                          ...prev,
                          [day.id]: !prev[day.id],
                        }))
                      }
                      onDeleteItem={handleDeleteItem}
                      onEditCost={(item) => setEditingCostItem(item)}
                      onEditTime={() => {
                        setModalTargetDayId(day.id);
                        setIsAddModalOpen(true);
                      }}
                      onOpenAddItem={(dayId) => {
                        setModalTargetDayId(dayId);
                        setIsAddModalOpen(true);
                      }}
                      onOptimizeRoute={() => {
                        toast.info('Tính năng Tối ưu lộ trình (PRO) đang được tối ưu.');
                      }}
                      onAddQuickItem={(dayId, title, startTime, endTime) => {
                        handleAddItem(
                          {
                            title,
                            startTime,
                            endTime,
                            note: '',
                          },
                          dayId
                        );
                      }}
                      onAttachPlaceToItem={handleAttachPlaceToItem}
                      destinationQuery={trip?.destination || 'Đà Nẵng'}
                      areaId={destinations[0]?.areaId}
                      latitude={destinations[0]?.latitude || 16.0544}
                      longitude={destinations[0]?.longitude || 108.2022}
                    />
                  ))}
                </div>

                {/* Divider between Itinerary and Budget */}
                <div className="border-t border-slate-200/80 my-8" />

                {/* Ngân Sách Section (Stitch c0260fd6...) */}
                <div className="space-y-4 pb-12 scroll-mt-4" id="budget-section">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Wallet className="h-5 w-5 text-[#FF6500]" />
                      <h2 className="text-[22px] font-extrabold text-slate-900 tracking-tight">
                        Ngân Sách & Chi Tiêu
                      </h2>
                    </div>
                  </div>

                  <div className="bg-slate-100/80 rounded-2xl p-6 flex flex-col sm:flex-row justify-between sm:items-center gap-6 border border-slate-200/60">
                    <div className="space-y-2">
                      <span className="text-xs text-slate-500 font-medium">Tổng ngân sách ước tính</span>
                      <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
                        {new Intl.NumberFormat('vi-VN').format(trip?.estimatedBudget || 0)} đ
                      </div>
                      <div className="text-xs text-slate-500">
                        Chuyến đi gồm {days.length} ngày • {trip?.destination || 'Đà Nẵng'}
                      </div>
                    </div>

                    <div className="flex flex-col space-y-1.5 text-xs text-slate-600 font-medium">
                      <div className="flex items-center gap-2 text-slate-700">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span>Trạng thái: Đang chuẩn bị hành trình</span>
                      </div>
                      <div className="text-slate-400">
                        Tính năng chia tiền và quyết toán chi tiết đang được mở rộng.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* CỘT 3: Collaboration Right Panel (Discussion & Interactive Map) */}
        <CollaborationRightPanel
          currentDay={currentDay}
          votingCards={votingCards}
          onCommitVotingCard={handleCommitVotingCard}
          onOpenCreatePoll={() => handleOpenPoll()}
          onDropPlace={handleDropPlaceToVoting}
        />
      </div>

      {/* Modals */}
      <AddItineraryItemModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={(data) => handleAddItem(data, modalTargetDayId || selectedDayId)}
        dayLabel={activeTargetDay?.label || `Ngày ${activeTargetDay?.dayNumber || 1}`}
      />

      <CreatePollModal
        isOpen={isPollModalOpen}
        onClose={() => setIsPollModalOpen(false)}
        onSubmit={(newCard) => {
          setVotingCards((prev) => [newCard, ...prev]);
          toast.success('Đã mở cuộc biểu quyết mới!', {
            description: `${newCard.placeName} đang chờ thành viên bỏ phiếu.`,
          });
        }}
        initialPlaceName={pollTargetPlace.name}
        initialImageUrl={pollTargetPlace.image}
        dayLabel={activeTargetDay?.label || `Ngày ${activeTargetDay?.dayNumber || 1}`}
      />

      <CreateCustomListModal
        isOpen={isCreateListModalOpen}
        onClose={() => setIsCreateListModalOpen(false)}
        onSubmit={(newTitle) => {
          const newList = {
            id: `list-${Date.now()}`,
            title: newTitle,
          };
          setCustomLists((prev) => [...prev, newList]);
          toast.success(`Đã thêm danh mục "${newTitle}" vào danh sách Khám phá!`);
        }}
      />

      <ViewAllGuidesModal
        isOpen={isViewAllModalOpen}
        onClose={() => setIsViewAllModalOpen(false)}
        guides={DEFAULT_COMMUNITY_GUIDES}
        destinations={destinations}
        onSelectDestination={(dest) => {
          toast.info(`Điểm đến: ${dest.name}`, {
            description: dest.address,
          });
        }}
      />

      <EditCostModal
        isOpen={!!editingCostItem}
        onClose={() => setEditingCostItem(null)}
        item={editingCostItem}
        onSaveCost={(itemId, newCost) => {
          setDays((prevDays) =>
            prevDays.map((d) => ({
              ...d,
              items: (d.items || []).map((it) =>
                it.id === itemId ? { ...it, costVND: newCost } : it
              ),
            }))
          );
          if (newCost !== undefined) {
            toast.success('Đã cập nhật chi phí thành công');
          } else {
            toast.info('Đã xóa chi phí');
          }
        }}
      />
    </div>
  );
}
