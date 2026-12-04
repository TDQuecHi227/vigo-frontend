import { useRef, useState, type KeyboardEvent } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Map as MapIcon,
  MapPin,
  Navigation,
  ThumbsUp,
  Users,
  Wallet,
} from 'lucide-react';
import { cn } from '@/utils/cn';

interface ItinerarySlot {
  id: string;
  time: string;
  title: string;
  area: string;
  costVnd: number;
  x: number;
  y: number;
  shortName: string;
  fromPoll?: boolean;
}

interface PollOption {
  id: string;
  name: string;
  note: string;
  baseVotes: number;
  time: string;
  area: string;
  costVnd: number;
  x: number;
  y: number;
  shortName: string;
}

interface DayPreviewData {
  shortLabel: string;
  label: string;
  summary: string;
  summaryWithPoll: string;
  items: ItinerarySlot[];
  pollTitle: string;
  pollOptions: PollOption[];
}

const SAMPLE_DAYS: Record<number, DayPreviewData> = {
  1: {
    shortLabel: 'Ngày 1',
    label: 'Ngày 1 • Khởi hành',
    summary: '4.2 km • 15 phút',
    summaryWithPoll: '5.8 km • 21 phút',
    items: [
      { id: 'd1-1', time: '08:30', title: 'Cà phê Túi Mơ To', area: 'Xuân Thọ', costVnd: 65000, x: 52, y: 42, shortName: 'Túi Mơ To' },
      { id: 'd1-2', time: '11:30', title: 'Cơm lam gà nướng Thảo Nguyên', area: 'Đankia', costVnd: 140000, x: 142, y: 30, shortName: 'Thảo Nguyên' },
      { id: 'd1-3', time: '15:00', title: 'Săn hoàng hôn đồi Thiên Phúc Đức', area: 'Phường 7', costVnd: 0, x: 184, y: 114, shortName: 'Thiên Phúc Đức' },
    ],
    pollTitle: 'Bình chọn bữa tối Ngày 1',
    pollOptions: [
      {
        id: 'lau-ga',
        name: 'Lẩu gà lá é Tao Ngộ',
        note: 'Gần trung tâm, dễ đi nhóm đông',
        baseVotes: 3,
        time: '18:30',
        area: 'Đường 3/4',
        costVnd: 110000,
        x: 274,
        y: 54,
        shortName: 'Tao Ngộ',
      },
      {
        id: 'nuong-ngoi',
        name: 'Nướng ngói Cu Đức',
        note: 'Không gian ấm, hợp buổi tối lạnh',
        baseVotes: 2,
        time: '18:30',
        area: 'Nguyễn Lương Bằng',
        costVnd: 135000,
        x: 272,
        y: 42,
        shortName: 'Cu Đức',
      },
    ],
  },
  2: {
    shortLabel: 'Ngày 2',
    label: 'Ngày 2 • Khám phá',
    summary: '11.8 km • 28 phút',
    summaryWithPoll: '13.4 km • 34 phút',
    items: [
      { id: 'd2-1', time: '05:30', title: 'Săn mây Cầu Đất Farm', area: 'Trạm Hành', costVnd: 90000, x: 52, y: 102, shortName: 'Cầu Đất' },
      { id: 'd2-2', time: '10:00', title: 'Thác Datanla & máng trượt', area: 'Đèo Prenn', costVnd: 170000, x: 132, y: 48, shortName: 'Datanla' },
      { id: 'd2-3', time: '18:30', title: 'Chợ đêm Đà Lạt & Hồ Xuân Hương', area: 'Trung tâm', costVnd: 120000, x: 274, y: 40, shortName: 'Chợ đêm' },
    ],
    pollTitle: 'Bình chọn cà phê chiều Ngày 2',
    pollOptions: [
      {
        id: 'cheo-veooo',
        name: 'Cheo Veooo Cafe',
        note: 'Ngắm thung lũng lúc chiều muộn',
        baseVotes: 3,
        time: '15:30',
        area: 'Dã Chiến',
        costVnd: 60000,
        x: 204,
        y: 112,
        shortName: 'Cheo Veooo',
      },
      {
        id: 'binh-minh',
        name: 'Bình Minh Ơi',
        note: 'Gần chợ đêm, tiện ghép lịch tối',
        baseVotes: 2,
        time: '15:30',
        area: 'Hoàng Hoa Thám',
        costVnd: 65000,
        x: 206,
        y: 104,
        shortName: 'Bình Minh Ơi',
      },
    ],
  },
  3: {
    shortLabel: 'Ngày 3',
    label: 'Ngày 3 • Thư giãn',
    summary: '3.1 km • 10 phút',
    summaryWithPoll: '4.6 km • 15 phút',
    items: [
      { id: 'd3-1', time: '09:00', title: 'Bánh mì xíu mại Hoàng Diệu', area: 'Phường 5', costVnd: 40000, x: 68, y: 96, shortName: 'Hoàng Diệu' },
      { id: 'd3-2', time: '11:00', title: 'Mua dâu & đặc sản tại vườn', area: 'Thánh Mẫu', costVnd: 150000, x: 170, y: 38, shortName: 'Vườn dâu' },
    ],
    pollTitle: 'Bình chọn điểm ghé trước khi về',
    pollOptions: [
      {
        id: 'ga-da-lat',
        name: 'Ga Đà Lạt',
        note: 'Chụp ảnh nhóm nhanh gọn',
        baseVotes: 4,
        time: '14:00',
        area: 'Quang Trung',
        costVnd: 50000,
        x: 266,
        y: 88,
        shortName: 'Ga Đà Lạt',
      },
      {
        id: 'quang-truong',
        name: 'Quảng trường Lâm Viên',
        note: 'Ngay trung tâm, tiện ra bến xe',
        baseVotes: 1,
        time: '14:00',
        area: 'Trần Quốc Toản',
        costVnd: 0,
        x: 264,
        y: 102,
        shortName: 'Quảng trường',
      },
    ],
  },
};

const formatCost = (costVnd: number) =>
  costVnd === 0 ? 'Miễn phí' : `${new Intl.NumberFormat('vi-VN').format(costVnd)}đ/người`;

export function PlannerPreviewShowcase() {
  const [activeDay, setActiveDay] = useState<number>(1);
  const [votesByDay, setVotesByDay] = useState<Record<number, string | null>>({
    1: null,
    2: null,
    3: null,
  });
  const [committedOptionIdByDay, setCommittedOptionIdByDay] = useState<Record<number, string | null>>({});
  const [rightPaneTab, setRightPaneTab] = useState<'vote' | 'map'>('vote');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const voteTabRef = useRef<HTMLButtonElement>(null);
  const mapTabRef = useRef<HTMLButtonElement>(null);
  const dayTabRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  const handleDayTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const days = [1, 2, 3];
    const currentIdx = days.indexOf(activeDay);
    let nextDay: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextDay = days[(currentIdx + 1) % days.length];
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextDay = days[(currentIdx - 1 + days.length) % days.length];
    else if (e.key === 'Home') nextDay = days[0];
    else if (e.key === 'End') nextDay = days[days.length - 1];

    if (nextDay !== null) {
      e.preventDefault();
      handleSelectDay(nextDay);
      dayTabRefs.current[nextDay]?.focus();
    }
  };

  const handleRightTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const next: 'vote' | 'map' =
        e.key === 'Home' ? 'vote' : e.key === 'End' ? 'map' : rightPaneTab === 'vote' ? 'map' : 'vote';
      setRightPaneTab(next);
      (next === 'vote' ? voteTabRef.current : mapTabRef.current)?.focus();
    }
  };

  const currentDay = SAMPLE_DAYS[activeDay];
  const selectedVoteId = votesByDay[activeDay];

  const pollOptions = currentDay.pollOptions.map((opt) => ({
    ...opt,
    displayVotes: opt.baseVotes + (selectedVoteId === opt.id ? 1 : 0),
  }));
  const totalVotes = pollOptions.reduce((sum, item) => sum + item.displayVotes, 0);

  const leadingOption = pollOptions.reduce((best, opt) => {
    if (opt.displayVotes > best.displayVotes) return opt;
    if (opt.displayVotes === best.displayVotes && opt.id === selectedVoteId) return opt;
    return best;
  }, pollOptions[0]);

  const committedOptionId = committedOptionIdByDay[activeDay] ?? null;
  const committedOption = committedOptionId
    ? pollOptions.find((opt) => opt.id === committedOptionId) ?? null
    : null;
  const currentSummary = committedOption ? currentDay.summaryWithPoll : currentDay.summary;
  const selectedOption = selectedVoteId
    ? pollOptions.find((opt) => opt.id === selectedVoteId) ?? null
    : null;

  const activeItems: ItinerarySlot[] = committedOption
    ? [
        ...currentDay.items,
        {
          id: `poll-${committedOption.id}`,
          time: committedOption.time,
          title: committedOption.name,
          area: committedOption.area,
          costVnd: committedOption.costVnd,
          x: committedOption.x,
          y: committedOption.y,
          shortName: committedOption.shortName,
          fromPoll: true,
        },
      ].sort((a, b) => a.time.localeCompare(b.time))
    : currentDay.items;

  const totalPerPerson = activeItems.reduce((sum, item) => sum + item.costVnd, 0);
  const perPersonText = new Intl.NumberFormat('vi-VN').format(totalPerPerson);
  const groupTotalText = new Intl.NumberFormat('vi-VN').format(totalPerPerson * 6);
  const groupBudgetText = `${currentDay.shortLabel}: ${groupTotalText}đ (${perPersonText}đ/người)`;

  const handleSelectDay = (day: number) => {
    setActiveDay(day);
    setLiveAnnouncement(`Đã chuyển sang ${SAMPLE_DAYS[day].label}`);
  };

  const handleVote = (opt: PollOption) => {
    const nextVote = selectedVoteId === opt.id ? null : opt.id;
    const nextOptions = currentDay.pollOptions.map((item) => ({
      ...item,
      displayVotes: item.baseVotes + (nextVote === item.id ? 1 : 0),
    }));
    const nextLeading = nextOptions.reduce((best, item) => {
      if (item.displayVotes > best.displayVotes) return item;
      if (item.displayVotes === best.displayVotes && item.id === nextVote) return item;
      return best;
    }, nextOptions[0]);

    setVotesByDay((prev) => ({ ...prev, [activeDay]: nextVote }));
    if (nextVote) {
      setLiveAnnouncement(
        nextVote === nextLeading.id
          ? `Đã bình chọn cho ${opt.name} ở ${currentDay.shortLabel}`
          : `Đã bình chọn cho ${opt.name} ở ${currentDay.shortLabel}. ${nextLeading.name} vẫn đang dẫn đầu.`
      );
    } else {
      setLiveAnnouncement(`Đã bỏ bình chọn ${opt.name} ở ${currentDay.shortLabel}`);
    }
  };

  const handleToggleCommit = () => {
    if (committedOption) {
      setCommittedOptionIdByDay((prev) => ({ ...prev, [activeDay]: null }));
      setLiveAnnouncement(`Đã gỡ ${committedOption.name} khỏi lịch trình ${currentDay.shortLabel}`);
      return;
    }
    setCommittedOptionIdByDay((prev) => ({ ...prev, [activeDay]: leadingOption.id }));
    setLiveAnnouncement(`Đã đưa ${leadingOption.name} vào lịch trình ${currentDay.shortLabel}`);
  };

  const handleSwitchCommit = () => {
    setCommittedOptionIdByDay((prev) => ({ ...prev, [activeDay]: leadingOption.id }));
    setLiveAnnouncement(`Đã đổi lịch trình ${currentDay.shortLabel} sang ${leadingOption.name}`);
  };

  const scrollToTimeline = () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('preview-timeline')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
  };

  const polylinePoints = activeItems.map((s) => `${s.x},${s.y}`).join(' ');

  return (
    <section id="xem-truoc" className="max-w-5xl mx-auto px-4 scroll-mt-24" aria-labelledby="planner-preview-heading">
      <div className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>

      <div className="overflow-hidden rounded-[24px] border border-border-warm bg-white shadow-xl">
        {/* Top Context Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-border-warm bg-white">
          <div className="text-left space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="planner-preview-heading"
                className="text-lg sm:text-xl font-extrabold text-ink tracking-tight leading-snug text-balance"
              >
                Chạm thử để xem lịch trình hoạt động ra sao
              </h2>
              <span className="text-xs font-bold text-ink bg-aqua-splash px-2.5 py-0.5 rounded-full">
                Bản xem thử
              </span>
            </div>
            <p className="text-xs sm:text-sm text-coastal-slate leading-relaxed text-pretty">
              1. Chọn ngày · 2. Bỏ phiếu · 3. Bấm &ldquo;Đưa vào lịch trình&rdquo; — lộ trình và chi phí sẽ tự cập nhật.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center shrink-0 rounded-full bg-aqua-foam border border-aqua-splash/70 px-3 py-1.5">
            <div className="flex -space-x-2" aria-hidden="true">
              <span className="h-6 w-6 rounded-full bg-deep-teal text-white text-xs font-bold grid place-items-center ring-2 ring-white">
                M
              </span>
              <span className="h-6 w-6 rounded-full bg-aqua-splash text-ink text-xs font-bold grid place-items-center ring-2 ring-white">
                A
              </span>
              <span className="h-6 w-6 rounded-full bg-ink text-white text-xs font-bold grid place-items-center ring-2 ring-white">
                L
              </span>
              <span className="h-6 w-6 rounded-full bg-white text-deep-teal text-xs font-bold grid place-items-center ring-2 ring-aqua-splash">
                +3
              </span>
            </div>
            <span className="text-xs font-bold text-deep-teal">Nhóm mẫu 6 người</span>
          </div>
        </div>

        {/* 3-Column Divided Workspace Preview (1-col mobile, 2-col tablet, 3-col desktop) */}
        <div className="grid grid-cols-1 md:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border-warm text-left">
          {/* Column 1: Day Rail */}
          <div className="md:col-span-12 lg:col-span-3 md:border-b lg:border-b-0 border-border-warm bg-sand/70 p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-ink px-1">
              <Calendar className="h-3.5 w-3.5 text-deep-teal" aria-hidden="true" />
              <span>Đà Lạt 3N2Đ</span>
            </div>
            <div
              className="grid grid-cols-3 lg:grid-cols-1 gap-1.5"
              role="tablist"
              aria-label="Chọn ngày trong lịch trình"
              onKeyDown={handleDayTabKeyDown}
            >
              {[1, 2, 3].map((day) => {
                const isActive = activeDay === day;
                return (
                  <button
                    key={day}
                    ref={(el) => {
                      dayTabRefs.current[day] = el;
                    }}
                    id={`preview-day-tab-${day}`}
                    type="button"
                    role="tab"
                    tabIndex={isActive ? 0 : -1}
                    aria-selected={isActive}
                    aria-controls="preview-timeline"
                    onClick={() => handleSelectDay(day)}
                    className={cn(
                      'w-full min-h-[44px] text-center lg:text-left px-2.5 lg:px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal',
                      isActive
                        ? 'bg-deep-teal text-white shadow-sm'
                        : 'bg-aqua-mist/60 text-deep-teal-hover hover:bg-aqua-mist'
                    )}
                  >
                    <span className="md:hidden">{SAMPLE_DAYS[day].shortLabel}</span>
                    <span className="hidden md:block truncate">{SAMPLE_DAYS[day].label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Column 2: Day Timeline */}
          <div
            id="preview-timeline"
            role="tabpanel"
            aria-labelledby={`preview-day-tab-${activeDay}`}
            className="md:col-span-7 lg:col-span-5 md:border-r lg:border-r-0 border-border-warm bg-white p-4 sm:p-5 space-y-3 scroll-mt-20"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-extrabold text-ink">{currentDay.label}</span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-deep-teal-hover bg-aqua-mist px-2.5 py-1 rounded-full tabular-nums">
                <Navigation className="h-3 w-3" aria-hidden="true" />
                {currentSummary}
              </span>
            </div>

            <ol className="divide-y divide-border-warm/60">
              {activeItems.map((slot, index) => (
                <li
                  key={slot.id}
                  className={cn(
                    'flex items-start gap-3 py-3 first:pt-1 last:pb-0',
                    slot.fromPoll && 'vigo-slot-enter bg-consensus-mint/65 border border-consensus-border my-1 px-3 py-3 rounded-xl'
                  )}
                >
                  <span
                    className={cn(
                      'h-6 w-6 rounded-full text-white text-xs font-bold tabular-nums grid place-items-center shrink-0 mt-0.5',
                      slot.fromPoll ? 'bg-consensus-emerald' : 'bg-deep-teal'
                    )}
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 sm:gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-ink leading-snug">{slot.title}</p>
                        {slot.fromPoll && (
                          <span className="text-xs font-bold text-consensus-emerald bg-consensus-mint border border-consensus-border px-2 py-0.5 rounded-full">
                            Đã chốt
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-coastal-slate mt-1">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="h-3 w-3 text-coastal-slate" aria-hidden="true" />
                          {slot.time}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-coastal-slate" aria-hidden="true" />
                          {slot.area}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-ink tabular-nums shrink-0 sm:pt-0.5">
                      {formatCost(slot.costVnd)}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Column 3: Vote / Map Switcher + Expense Split */}
          <div className="md:col-span-5 lg:col-span-4 bg-aqua-foam flex flex-col justify-between divide-y divide-border-warm">
            <div className="p-4 sm:p-5 space-y-3">
              <div className="md:hidden flex items-center justify-between gap-2 text-xs text-coastal-slate bg-white/90 border-b border-border-warm -mx-4 -mt-4 px-4 py-1">
                <span className="tabular-nums">
                  Lịch <strong className="text-ink">{currentDay.shortLabel}</strong>: {activeItems.length} điểm dừng
                </span>
                <button
                  type="button"
                  onClick={scrollToTimeline}
                  className="min-h-[44px] px-2 inline-flex items-center font-bold text-deep-teal underline underline-offset-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal rounded-sm"
                >
                  Xem lịch ở trên
                </button>
              </div>
              {/* Segmented Mode Dock */}
              <div
                className="grid grid-cols-2 gap-1 rounded-lg bg-aqua-mist p-1"
                role="tablist"
                aria-label="Chế độ xem cột phải"
                onKeyDown={handleRightTabKeyDown}
              >
                <button
                  ref={voteTabRef}
                  id="preview-tab-vote"
                  type="button"
                  role="tab"
                  tabIndex={rightPaneTab === 'vote' ? 0 : -1}
                  aria-selected={rightPaneTab === 'vote'}
                  aria-controls="preview-right-tabpanel"
                  onClick={() => setRightPaneTab('vote')}
                  className={cn(
                    'min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal',
                    rightPaneTab === 'vote' ? 'bg-white text-deep-teal shadow-sm' : 'text-coastal-slate hover:text-ink'
                  )}
                >
                  <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                  Bình chọn
                </button>
                <button
                  ref={mapTabRef}
                  id="preview-tab-map"
                  type="button"
                  role="tab"
                  tabIndex={rightPaneTab === 'map' ? 0 : -1}
                  aria-selected={rightPaneTab === 'map'}
                  aria-controls="preview-right-tabpanel"
                  onClick={() => setRightPaneTab('map')}
                  className={cn(
                    'min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal',
                    rightPaneTab === 'map' ? 'bg-white text-deep-teal shadow-sm' : 'text-coastal-slate hover:text-ink'
                  )}
                >
                  <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  Bản đồ
                </button>
              </div>

              <div
                id="preview-right-tabpanel"
                role="tabpanel"
                aria-labelledby={rightPaneTab === 'vote' ? 'preview-tab-vote' : 'preview-tab-map'}
              >
                {rightPaneTab === 'vote' ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-deep-teal leading-snug">{currentDay.pollTitle}</span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-deep-teal-hover bg-aqua-mist px-2.5 py-0.5 rounded-full tabular-nums shrink-0">
                        <span className="h-1.5 w-1.5 rounded-full bg-deep-teal" aria-hidden="true" />
                        {totalVotes} phiếu
                      </span>
                    </div>

                    <div className="space-y-2" role="group" aria-label={currentDay.pollTitle}>
                      {pollOptions.map((opt) => {
                        const selected = selectedVoteId === opt.id;
                        const pct = Math.round((opt.displayVotes / totalVotes) * 100);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => handleVote(opt)}
                            className={cn(
                              'w-full min-h-[44px] text-left py-2.5 px-3 rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal',
                              selected
                                ? 'bg-white border-deep-teal ring-1 ring-deep-teal shadow-sm'
                                : 'bg-white border-border-warm hover:border-deep-teal/60 shadow-sm'
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs sm:text-sm font-bold text-ink leading-snug flex items-center gap-2">
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    'h-4 w-4 rounded-full shrink-0 grid place-items-center transition-colors',
                                    selected
                                      ? 'bg-deep-teal border-2 border-deep-teal text-white'
                                      : 'border-2 border-border-input bg-white'
                                  )}
                                >
                                  {selected && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                                </span>
                                {opt.name}
                              </span>
                              <span className="text-xs font-bold text-deep-teal tabular-nums shrink-0">{pct}%</span>
                            </div>
                            <p className="text-xs text-coastal-slate leading-relaxed mt-0.5 pl-6">{opt.note}</p>
                            <div className="mt-2 ml-6 h-1.5 rounded-full bg-aqua-mist overflow-hidden">
                              <div
                                className="h-full rounded-full bg-deep-teal transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <p className="text-xs text-coastal-slate leading-relaxed tabular-nums text-pretty">
                      {committedOption && committedOption.id !== leadingOption.id ? (
                        <>
                          Đang trong lịch: <strong className="text-ink">{committedOption.name}</strong>.{' '}
                          <strong className="text-ink">{leadingOption.name}</strong> hiện dẫn đầu ({leadingOption.displayVotes}/{totalVotes}{'\u00A0'}phiếu).
                        </>
                      ) : committedOption ? (
                        <>
                          Đã chốt vào lịch: <strong className="text-ink">{committedOption.name}</strong>.
                        </>
                      ) : selectedOption && selectedOption.id !== leadingOption.id ? (
                        <>
                          Bạn vừa chọn <strong className="text-ink">{selectedOption.name}</strong>, nhưng{' '}
                          <strong className="text-ink">{leadingOption.name}</strong> vẫn nhiều phiếu hơn ({leadingOption.displayVotes}/{totalVotes}{'\u00A0'}phiếu).
                        </>
                      ) : (
                        <>
                          Đang dẫn đầu: <strong className="text-ink">{leadingOption.name}</strong> ({leadingOption.displayVotes}/{totalVotes}{'\u00A0'}phiếu)
                        </>
                      )}
                    </p>

                    {committedOption && committedOption.id !== leadingOption.id ? (
                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={handleSwitchCommit}
                          className="w-full min-h-[44px] rounded-lg px-3 py-2 text-xs font-bold bg-aqua-mist text-deep-teal border border-aqua-splash hover:bg-aqua-splash/40 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal"
                        >
                          Đổi sang: {leadingOption.name}
                        </button>
                        <button
                          type="button"
                          onClick={handleToggleCommit}
                          className="w-full min-h-[44px] rounded-lg px-3 py-2 text-xs font-bold bg-white text-ink border border-border-input hover:bg-sand transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal"
                        >
                          Gỡ khỏi lịch trình: {committedOption.name}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleToggleCommit}
                        className={cn(
                          'w-full min-h-[44px] rounded-lg px-3 py-2 text-xs font-bold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal',
                          committedOption
                            ? 'bg-white text-ink border-border-input hover:bg-sand'
                            : 'bg-aqua-mist text-deep-teal border-aqua-splash hover:bg-aqua-splash/40'
                        )}
                      >
                        {committedOption
                          ? `Gỡ khỏi lịch trình: ${committedOption.name}`
                          : `Đưa vào lịch trình: ${leadingOption.name}`}
                      </button>
                    )}

                    {committedOption && (
                      <p className="md:hidden text-xs font-medium text-consensus-emerald text-pretty">
                        Đã thêm {committedOption.time} · {committedOption.name} vào {currentDay.shortLabel}.
                      </p>
                    )}

                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-deep-teal">Lộ trình {currentDay.shortLabel}</span>
                      <span className="text-xs font-semibold text-coastal-slate tabular-nums">{currentSummary}</span>
                    </div>
                    <svg
                      viewBox="0 0 320 155"
                      role="img"
                      aria-label={`Sơ đồ lộ trình ${currentDay.shortLabel}: ${activeItems.map((s, i) => `${i + 1}. ${s.shortName}`).join(', ')}`}
                      className="w-full h-40 rounded-xl bg-sand border border-border-warm"
                    >
                      <path
                        d="M178 68 Q208 56 238 67 Q252 77 234 86 Q204 92 178 81 Z"
                        fill="#DDF1F2"
                        stroke="#85CED1"
                        strokeWidth="1"
                      />
                      <path d="M0 46 Q 96 18 192 52 T 320 38" fill="none" stroke="#E6E0D4" strokeWidth="1" />
                      <path d="M0 112 Q 118 88 224 124 T 320 104" fill="none" stroke="#E6E0D4" strokeWidth="1" />
                      <path d="M28 22 Q 125 84 304 134" fill="none" stroke="#C5BEB0" strokeWidth="0.9" strokeDasharray="3 3" />
                      <polyline
                        key={`${activeDay}-${activeItems.length}`}
                        fill="none"
                        stroke="#16697A"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="vigo-route-draw"
                        points={polylinePoints}
                      />
                      {activeItems.map((stop, idx) => {
                        const labelAbove = stop.y > 85;
                        return (
                          <g key={stop.id}>
                            <circle
                              cx={stop.x}
                              cy={stop.y}
                              r="11"
                              fill={stop.fromPoll ? '#0F764A' : '#16697A'}
                              stroke="#FFFFFF"
                              strokeWidth="1.5"
                            />
                            <text x={stop.x} y={stop.y + 4} textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
                              {idx + 1}
                            </text>
                            <text
                              x={stop.x}
                              y={labelAbove ? stop.y - 16 : stop.y + 24}
                              textAnchor="middle"
                              fill="#12303A"
                              stroke="#F7F4EE"
                              strokeWidth="3.5"
                              strokeLinejoin="round"
                              paintOrder="stroke"
                              fontSize="11"
                              fontWeight="600"
                            >
                              {stop.shortName}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                    <p className="text-xs text-coastal-slate leading-relaxed text-pretty">
                      Sơ đồ lộ trình minh họa theo thứ tự điểm dừng trong ngày để cả nhóm dễ hình dung hướng di chuyển.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-aqua-mist/60 text-ink border-t border-aqua-splash/60 px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-8 w-8 rounded-lg bg-deep-teal text-white grid place-items-center shrink-0">
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-coastal-slate">Tạm tính chia đều 6 người</p>
                  <p className="text-xs sm:text-sm text-deep-teal font-bold tabular-nums leading-snug">{groupBudgetText}</p>
                </div>
              </div>
              <Users className="h-4 w-4 text-deep-teal shrink-0" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
