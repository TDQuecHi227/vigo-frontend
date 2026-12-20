import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Menu, Plus, Search, X } from 'lucide-react';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { NotificationQuickPopover } from '@/features/notifications/components/NotificationQuickPopover';

export interface DashboardHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
  onOpenMobileSidebar: () => void;
  onOpenCreateModal?: () => void;
}

function getGreetingByHour(hour: number): string {
  if (hour < 12) return 'Chào buổi sáng';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

export function DashboardHeader({
  searchQuery,
  onSearchChange,
  onClearSearch,
  onOpenMobileSidebar,
  onOpenCreateModal,
}: DashboardHeaderProps) {
  const user = useAuthStore((state) => state.user);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const showSearchInput = isSearchOpen || searchQuery.length > 0;

  const displayName = user?.displayName?.trim() || 'bạn';
  const greeting = getGreetingByHour(new Date().getHours());

  const openSearch = () => {
    setIsSearchOpen(true);
    requestAnimationFrame(() => searchInputRef.current?.focus());
  };

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsSearchOpen(true);
        requestAnimationFrame(() => searchInputRef.current?.focus());
        return;
      }

      if (event.key === '/' && !isEditable && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        setIsSearchOpen(true);
        requestAnimationFrame(() => searchInputRef.current?.focus());
      }
    };

    document.addEventListener('keydown', handleShortcut);
    return () => document.removeEventListener('keydown', handleShortcut);
  }, []);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start sm:items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Mở menu điều hướng"
          className="lg:hidden inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border-default bg-card text-ink-secondary hover:bg-surface hover:text-ink-primary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="text-left min-w-0 flex-1">
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-ink-primary leading-tight">
            {greeting}, {displayName}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Cùng ViGo lên kế hoạch cho hành trình tiếp theo của bạn
          </p>
        </div>
      </div>

      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3">
        {onOpenCreateModal && (
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="lg:hidden inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-primary hover:bg-primary-hover active:bg-primary-active active:scale-[0.98] px-4 text-xs sm:text-sm font-bold text-white shadow-xs transition-[transform,background-color] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Tạo chuyến đi</span>
          </button>
        )}

        {showSearchInput ? (
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            className="relative min-w-[200px] flex-1 sm:flex-initial sm:w-64 lg:w-72"
          >
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-secondary"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  onClearSearch();
                  setIsSearchOpen(false);
                }
              }}
              onBlur={() => {
                if (!searchQuery.trim()) {
                  setIsSearchOpen(false);
                }
              }}
              placeholder="Tìm chuyến đi"
              aria-label="Tìm chuyến đi hoặc điểm đến"
              className="h-11 w-full rounded-full border border-border-default bg-card pl-10 pr-11 text-sm text-ink-primary placeholder:text-ink-secondary/80 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
            />
            <button
              type="button"
              onClick={() => {
                onClearSearch();
                setIsSearchOpen(false);
              }}
              aria-label="Đóng tìm kiếm"
              className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex size-10 items-center justify-center rounded-full text-ink-secondary hover:text-ink-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={openSearch}
            aria-label="Tìm chuyến đi"
            title="Tìm chuyến đi"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border-default bg-card text-ink-secondary hover:bg-surface hover:text-ink-primary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Search size={19} aria-hidden="true" />
          </button>
        )}

        <NotificationQuickPopover />
      </div>
    </header>
  );
}
