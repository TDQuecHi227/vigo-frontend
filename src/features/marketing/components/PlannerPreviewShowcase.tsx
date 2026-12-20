import { useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { cn } from '@/utils/cn';
import { ScrollReveal } from './ScrollReveal';
import { marketingCtaLinkClass } from './marketingStyles';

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

export function PlannerPreviewShowcase() {
  const { isAuthenticated } = useAuthStore();
  const [activeDay, setActiveDay] = useState<number>(1);
  const [leftView, setLeftView] = useState<'day' | 'budget'>('day');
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
    setLeftView('day');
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
    setLeftView('day');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('preview-timeline')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
  };

  const polylinePoints = activeItems.map((s) => `${s.x},${s.y}`).join(' ');

  return (
    <section id="xem-truoc" className="max-w-5xl mx-auto px-4 scroll-mt-24" aria-labelledby="planner-preview-heading">
      <div className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>

      <ScrollReveal>
        <div className="overflow-hidden rounded-[24px] border border-border-default bg-white shadow-md">
        {/* Top Context Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-border-default">
          <div className="text-left space-y-1">
            <h2
              id="planner-preview-heading"
              className="text-lg sm:text-xl font-extrabold text-ink-primary tracking-tight leading-snug text-balance"
            >
              Chạm thử để xem lịch trình hoạt động ra sao
            </h2>
            <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed text-pretty">
              1. Chọn ngày · 2. Bỏ phiếu · 3. Bấm &ldquo;Đưa vào lịch trình&rdquo; — lộ trình và chi phí sẽ tự cập nhật.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-center shrink-0">
            <div className="flex -space-x-2" aria-hidden="true">
              <span className="h-6 w-6 rounded-full bg-primary-hover text-white text-xs font-bold grid place-items-center ring-2 ring-white">
                M
              </span>
              <span className="h-6 w-6 rounded-full bg-secondary text-ink-primary text-xs font-bold grid place-items-center ring-2 ring-white">
                A
              </span>
              <span className="h-6 w-6 rounded-full bg-ink-primary text-white text-xs font-bold grid place-items-center ring-2 ring-white">
                L
              </span>
              <span className="h-6 w-6 rounded-full bg-white text-ink-primary text-xs font-bold grid place-items-center ring-2 ring-secondary">
                +3
              </span>
            </div>
            <span className="text-xs font-bold text-ink-primary">Nhóm mẫu 6 người</span>
          </div>
        </div>

        {/* 3-Column Divided Workspace Preview (1-col mobile, 2-col tablet, 3-col desktop) */}
        <div className="grid grid-cols-1 md:grid-cols-12 lg:divide-x divide-border-default text-left">
          {/* Column 1: Day Rail */}
          <div className="md:col-span-12 lg:col-span-3 border-b lg:border-b-0 border-border-default bg-surface/65 p-4 sm:p-5 space-y-3">
            <div className="text-xs font-semibold text-ink-secondary px-1">
              Lịch trình Đà Lạt 3N2Đ
            </div>
            <div
              className="grid grid-cols-3 lg:grid-cols-1 gap-2.5"
              role="tablist"
              aria-label="Chọn ngày trong lịch trình"
              onKeyDown={handleDayTabKeyDown}
            >
              {[1, 2, 3].map((day) => {
                const isActive = leftView === 'day' && activeDay === day;
                return (
                  <button
                    key={day}
                    ref={(el) => {
                      dayTabRefs.current[day] = el;
                    }}
                    id={`preview-day-tab-${day}`}
                    type="button"
                    role="tab"
                    tabIndex={activeDay === day ? 0 : -1}
                    aria-selected={isActive}
                    aria-controls="preview-timeline"
                    onClick={() => handleSelectDay(day)}
                    className={cn(
                      'w-full min-h-[44px] text-center lg:text-left px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                      isActive
                        ? 'bg-ink-primary text-white border border-ink-primary'
                        : 'bg-white text-ink-primary border border-border-subtle hover:border-border-default'
                    )}
                  >
                    <span className="md:hidden">{SAMPLE_DAYS[day].shortLabel}</span>
                    <span className="hidden md:block truncate">{SAMPLE_DAYS[day].label}</span>
                  </button>
                );
              })}
            </div>

            <button
              id="preview-budget-tab"
              type="button"
              aria-pressed={leftView === 'budget'}
              onClick={() => {
                setLeftView('budget');
                setLiveAnnouncement(`Đã chuyển sang Ngân sách ${currentDay.shortLabel}`);
              }}
              className={cn(
                'min-h-[44px] px-1 text-left text-xs transition-colors cursor-pointer bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md',
                leftView === 'budget'
                  ? 'font-extrabold text-ink-primary underline underline-offset-4'
                  : 'font-semibold text-ink-secondary hover:text-ink-primary'
              )}
            >
              Ngân sách
            </button>
          </div>

          {/* Column 2: Day Timeline or Budget View */}
          <div
            id="preview-timeline"
            role="tabpanel"
            aria-labelledby={leftView === 'budget' ? 'preview-budget-tab' : `preview-day-tab-${activeDay}`}
            className="md:col-span-7 lg:col-span-5 border-b md:border-b-0 md:border-r lg:border-r-0 border-border-default p-4 sm:p-5 space-y-3 scroll-mt-20"
          >
            {leftView === 'budget' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-ink-primary">
                    Ngân sách · {currentDay.shortLabel}
                  </span>
                </div>

                <div className="rounded-xl border border-border-subtle bg-surface/75 p-3.5 space-y-1">
                  <p className="text-xs font-semibold text-ink-secondary">Tạm tính chia đều 6 người</p>
                  <p className="text-sm font-extrabold text-ink-primary tabular-nums">{groupBudgetText}</p>
                </div>

                <div className="divide-y divide-border-subtle">
                  {activeItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                      <span className="font-medium text-ink-primary truncate">{item.title}</span>
                      <span className="font-semibold text-ink-secondary tabular-nums shrink-0">
                        {item.costVnd === 0
                          ? 'Miễn phí'
                          : `${new Intl.NumberFormat('vi-VN').format(item.costVnd)}đ/người`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-ink-primary">{currentDay.label}</span>
                </div>

                <ol className="space-y-2.5">
                  {activeItems.map((slot) => (
                    <li
                      key={slot.id}
                      className={cn(
                        'flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface/75 px-3.5 py-2.5',
                        slot.fromPoll && 'vigo-slot-enter border-secondary-hover/45 bg-secondary-soft/30'
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xs font-medium text-ink-secondary tabular-nums shrink-0 w-10">
                          {slot.time}
                        </span>
                        <p className="text-xs sm:text-sm font-semibold text-ink-primary truncate">
                          {slot.title}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'text-xs font-medium shrink-0',
                          slot.fromPoll ? 'text-secondary-hover font-semibold' : 'text-ink-secondary'
                        )}
                      >
                        Đã chốt
                      </span>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </div>

          {/* Column 3: Vote / Map Switcher + Expense Split */}
          <div className="md:col-span-5 lg:col-span-4 flex flex-col justify-between divide-y divide-border-default">
            <div className="p-4 sm:p-5 space-y-3">
              <div className="md:hidden flex items-center justify-between gap-2 text-xs text-ink-secondary border-b border-border-default -mx-4 -mt-4 px-4 py-1">
                <span className="tabular-nums">
                  Lịch <strong className="text-ink-primary">{currentDay.shortLabel}</strong>: {activeItems.length} điểm dừng
                </span>
                <button
                  type="button"
                  onClick={scrollToTimeline}
                  className="min-h-[44px] px-2 inline-flex items-center font-bold text-ink-primary underline underline-offset-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
                >
                  Xem lịch ở trên
                </button>
              </div>
              {/* Segmented Mode Dock */}
              <div
                className="grid grid-cols-2 gap-1 rounded-lg bg-surface p-1"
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
                    'min-h-[44px] inline-flex items-center justify-center rounded-md text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                    rightPaneTab === 'vote' ? 'bg-white text-ink-primary' : 'text-ink-secondary hover:text-ink-primary'
                  )}
                >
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
                    'min-h-[44px] inline-flex items-center justify-center rounded-md text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                    rightPaneTab === 'map' ? 'bg-white text-ink-primary' : 'text-ink-secondary hover:text-ink-primary'
                  )}
                >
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
                      <span className="text-sm font-extrabold text-ink-primary leading-snug">{currentDay.pollTitle}</span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-secondary-hover bg-white border border-secondary-hover/45 px-2.5 py-0.5 rounded-full tabular-nums shrink-0">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
                        {totalVotes} phiếu
                      </span>
                    </div>

                    <div className="divide-y divide-border-default -mx-4 sm:-mx-5" role="group" aria-label={currentDay.pollTitle}>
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
                              'w-full min-h-[44px] text-left py-3 px-4 sm:px-5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary',
                              selected
                                ? 'bg-surface/70'
                                : 'hover:bg-slate-50'
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs sm:text-sm font-bold text-ink-primary leading-snug flex items-center gap-2">
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    'h-4 w-4 rounded-full shrink-0 grid place-items-center transition-colors',
                                    selected
                                      ? 'bg-primary border-2 border-primary text-white'
                                      : 'border-2 border-border-default bg-white'
                                  )}
                                >
                                  {selected && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                                </span>
                                {opt.name}
                              </span>
                              <span className="text-xs font-bold text-ink-primary tabular-nums shrink-0">{pct}%</span>
                            </div>
                            <p className="text-xs text-ink-secondary leading-relaxed mt-0.5 pl-6">{opt.note}</p>
                            <div className="mt-2 ml-6 h-1.5 rounded-full bg-secondary-soft overflow-hidden">
                              <div
                                className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-300"
                                style={{ transform: `scaleX(${pct / 100})` }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <p className="text-xs text-ink-secondary leading-relaxed tabular-nums text-pretty">
                      {committedOption && committedOption.id !== leadingOption.id ? (
                        <>
                          Đang trong lịch: <strong className="text-ink-primary">{committedOption.name}</strong>.{' '}
                          <strong className="text-ink-primary">{leadingOption.name}</strong> hiện dẫn đầu ({leadingOption.displayVotes}/{totalVotes}{'\u00A0'}phiếu).
                        </>
                      ) : committedOption ? (
                        <>
                          Đã chốt vào lịch: <strong className="text-ink-primary">{committedOption.name}</strong>.
                        </>
                      ) : selectedOption && selectedOption.id !== leadingOption.id ? (
                        <>
                          Bạn vừa chọn <strong className="text-ink-primary">{selectedOption.name}</strong>, nhưng{' '}
                          <strong className="text-ink-primary">{leadingOption.name}</strong> vẫn nhiều phiếu hơn ({leadingOption.displayVotes}/{totalVotes}{'\u00A0'}phiếu).
                        </>
                      ) : (
                        <>
                          Đang dẫn đầu: <strong className="text-ink-primary">{leadingOption.name}</strong> ({leadingOption.displayVotes}/{totalVotes}{'\u00A0'}phiếu)
                        </>
                      )}
                    </p>

                    {committedOption && committedOption.id !== leadingOption.id ? (
                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={handleSwitchCommit}
                          className="w-full min-h-[44px] rounded-lg px-3 py-2 text-xs font-bold bg-secondary-soft text-ink-primary border border-secondary hover:bg-secondary/40 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          Đổi sang: {leadingOption.name}
                        </button>
                        <button
                          type="button"
                          onClick={handleToggleCommit}
                          className="w-full min-h-[44px] rounded-lg px-3 py-2 text-xs font-bold bg-white text-ink-primary border border-border-default hover:bg-surface transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          Gỡ khỏi lịch trình: {committedOption.name}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleToggleCommit}
                        className={cn(
                          'w-full min-h-[44px] rounded-lg px-3 py-2 text-xs font-bold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                          committedOption
                            ? 'bg-white text-ink-primary border-border-default hover:bg-surface'
                            : 'bg-secondary-soft text-ink-primary border-secondary hover:bg-secondary/40'
                        )}
                      >
                        {committedOption
                          ? `Gỡ khỏi lịch trình: ${committedOption.name}`
                          : `Đưa vào lịch trình: ${leadingOption.name}`}
                      </button>
                    )}

                    {committedOption && (
                      <p className="md:hidden text-xs font-medium text-success text-pretty">
                        Đã thêm {committedOption.time} · {committedOption.name} vào {currentDay.shortLabel}.
                      </p>
                    )}

                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-ink-primary">Lộ trình {currentDay.shortLabel}</span>
                      <span className="text-xs font-semibold text-ink-secondary tabular-nums">{currentSummary}</span>
                    </div>
                    <svg
                      viewBox="0 0 320 155"
                      role="img"
                      aria-label={`Sơ đồ lộ trình ${currentDay.shortLabel}: ${activeItems.map((s, i) => `${i + 1}. ${s.shortName}`).join(', ')}`}
                      className="w-full h-40 rounded-xl bg-surface border border-border-default"
                    >
                      <path
                        d="M178 68 Q208 56 238 67 Q252 77 234 86 Q204 92 178 81 Z"
                        fill="#E6F7F6"
                        stroke="#00A699"
                        strokeWidth="1"
                      />
                      <path d="M0 46 Q 96 18 192 52 T 320 38" fill="none" stroke="#EBEBEB" strokeWidth="1" />
                      <path d="M0 112 Q 118 88 224 124 T 320 104" fill="none" stroke="#EBEBEB" strokeWidth="1" />
                      <path d="M28 22 Q 125 84 304 134" fill="none" stroke="#DDDDDD" strokeWidth="0.9" strokeDasharray="3 3" />
                      <polyline
                        key={`${activeDay}-${activeItems.length}`}
                        fill="none"
                        stroke="#00A699"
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
                              fill={stop.fromPoll ? '#1E8E3E' : '#00A699'}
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
                              fill="#222222"
                              stroke="#F7F7F7"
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
                    <p className="text-xs text-ink-secondary leading-relaxed text-pretty">
                      Sơ đồ lộ trình minh họa theo thứ tự điểm dừng trong ngày để cả nhóm dễ hình dung hướng di chuyển.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Conversion Bridge CTA Footer */}
        <div className="border-t border-border-default bg-surface/65 px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm font-semibold text-ink-primary">
            Thích cách xếp lịch này? Mở bảng lịch trình riêng cho nhóm bạn chỉ trong vài phút.
          </p>
          <Link
            to={isAuthenticated ? '/home' : '/register'}
            state={isAuthenticated ? undefined : { returnTo: '/' }}
            className={cn(marketingCtaLinkClass, 'min-h-[44px] px-5 py-2 text-xs sm:text-sm shrink-0')}
          >
            {isAuthenticated ? 'Vào bảng điều khiển' : 'Tạo chuyến đi ngay'}
          </Link>
        </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
