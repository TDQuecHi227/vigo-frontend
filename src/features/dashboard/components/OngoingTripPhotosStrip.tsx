import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueries } from '@tanstack/react-query';
import { endOfDay, parseISO, startOfDay } from 'date-fns';
import { Camera, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { photoApi } from '@/features/photos/api/photoApi';
import { photoKeys } from '@/features/photos/hooks/usePhotos';
import type { TripPhoto } from '@/features/photos/types/photo.types';
import type { TripResponse } from '@/features/trip/types/trip.types';

export interface OngoingTripPhotosStripProps {
  trips: TripResponse[];
}

interface EnrichedTripPhoto extends TripPhoto {
  activityTitle: string;
  uploaderName: string;
  uploaderAvatar?: string;
}

const MAX_ITEMS_TO_FETCH = 12;
const MAX_VISIBLE_CARDS = 6;

function seenStorageKey(userId: string): string {
  return `vigo_seen_trip_photos_${userId || 'guest'}`;
}

function readSeenIds(userId: string): Record<string, true> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(seenStorageKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return {};
    const map: Record<string, true> = {};
    for (const id of parsed) {
      if (typeof id === 'string') map[id] = true;
    }
    return map;
  } catch {
    return {};
  }
}

function writeSeenIds(userId: string, map: Record<string, true>) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(seenStorageKey(userId), JSON.stringify(Object.keys(map).slice(-200)));
  } catch {
    // Ignore storage quota errors
  }
}

function isTripOngoing(trip: TripResponse, nowTs: number): boolean {
  if (!trip.startDate) return false;
  try {
    const start = startOfDay(parseISO(trip.startDate)).getTime();
    const end = trip.endDate
      ? endOfDay(parseISO(trip.endDate)).getTime()
      : endOfDay(parseISO(trip.startDate)).getTime();
    return Number.isFinite(start) && Number.isFinite(end) && nowTs >= start && nowTs <= end;
  } catch {
    return false;
  }
}

export function OngoingTripPhotosStrip({ trips }: OngoingTripPhotosStripProps) {
  const userId = useAuthStore((state) => state.user?.id || '');
  const [nowTs] = useState(() => Date.now());
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});
  const [seenIds, setSeenIds] = useState<Record<string, true>>(() => readSeenIds(userId));

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  const ongoingTrip = useMemo(() => {
    const active = trips
      .filter((trip) => isTripOngoing(trip, nowTs))
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
    return active[0] ?? null;
  }, [trips, nowTs]);

  const activityItems = useMemo(() => {
    if (!ongoingTrip) return [];
    const items: Array<{ id: string; title: string }> = [];
    for (const day of ongoingTrip.itineraryDays || []) {
      for (const item of day.items || []) {
        items.push({ id: item.id, title: item.title });
        if (items.length >= MAX_ITEMS_TO_FETCH) return items;
      }
    }
    return items;
  }, [ongoingTrip]);

  const photoQueries = useQueries({
    queries: activityItems.map((item) => ({
      queryKey: photoKeys.album(ongoingTrip?.id || '', item.id, userId),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        photoApi.list(ongoingTrip?.id || '', item.id, signal),
      enabled: Boolean(ongoingTrip?.id && item.id && userId),
      staleTime: 60_000,
      retry: false,
    })),
  });

  const isLoading =
    activityItems.length > 0 && photoQueries.some((query) => query.isPending);
  const isAllError =
    activityItems.length > 0 &&
    !isLoading &&
    photoQueries.every((query) => query.isError);

  const photos = useMemo<EnrichedTripPhoto[]>(() => {
    if (!ongoingTrip) return [];
    const membersById = new Map(
      (ongoingTrip.members || []).map((m) => [m.userId, m])
    );

    const collected: EnrichedTripPhoto[] = [];
    const seen = new Set<string>();

    photoQueries.forEach((query, idx) => {
      const activityTitle = activityItems[idx]?.title || 'Hoạt động';
      for (const photo of query.data || []) {
        if (seen.has(photo.id)) continue;
        seen.add(photo.id);
        const member = membersById.get(photo.uploaderUserId);
        collected.push({
          ...photo,
          activityTitle,
          uploaderName: member?.displayName || 'Thành viên',
          uploaderAvatar: member?.avatarUrl,
        });
      }
    });

    return collected.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [ongoingTrip, photoQueries, activityItems]);

  const markAsSeen = useCallback(
    (photoId?: string) => {
      if (!photoId) return;
      setSeenIds((prev) => {
        if (prev[photoId]) return prev;
        const next: Record<string, true> = { ...prev, [photoId]: true };
        writeSeenIds(userId, next);
        return next;
      });
    },
    [userId]
  );

  const openPhotoAt = (index: number, triggerEl?: HTMLButtonElement | null) => {
    if (triggerEl) {
      lastTriggerRef.current = triggerEl;
    }
    setSelectedIndex(index);
    markAsSeen(photos[index]?.id);
  };

  const closeModal = useCallback(() => {
    setSelectedIndex(null);
    const trigger = lastTriggerRef.current;
    if (trigger && trigger.isConnected) {
      requestAnimationFrame(() => trigger.focus());
    }
  }, []);

  useEffect(() => {
    if (selectedIndex === null) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
        return;
      }
      if (event.key === 'ArrowLeft') {
        setSelectedIndex((prev) => {
          if (prev === null || prev <= 0) return prev;
          const next = prev - 1;
          markAsSeen(photos[next]?.id);
          return next;
        });
        return;
      }
      if (event.key === 'ArrowRight') {
        setSelectedIndex((prev) => {
          if (prev === null || prev + 1 >= photos.length) return prev;
          const next = prev + 1;
          markAsSeen(photos[next]?.id);
          return next;
        });
        return;
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [selectedIndex, photos, markAsSeen, closeModal]);

  // Hide completely when there is no ongoing trip
  if (!ongoingTrip) {
    return null;
  }

  const visiblePhotos = photos.slice(0, MAX_VISIBLE_CARDS);
  const overflowCount = Math.max(0, photos.length - MAX_VISIBLE_CARDS);
  const selectedPhoto =
    selectedIndex !== null && selectedIndex >= 0 && selectedIndex < photos.length
      ? photos[selectedIndex]
      : null;

  return (
    <section aria-label="Khoảnh khắc chuyến đi đang diễn ra" className="space-y-3 text-left">
      {isLoading && photos.length === 0 ? (
        <div className="flex flex-wrap gap-2.5 pb-1">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="w-[84px] h-[112px] shrink-0 rounded-2xl bg-surface animate-pulse border border-border-subtle"
            />
          ))}
        </div>
      ) : isAllError && photos.length === 0 ? (
        <div className="rounded-2xl border border-error/30 bg-error-bg px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm font-semibold text-error">
            Chưa tải được ảnh chuyến đi.
          </p>
          <button
            type="button"
            onClick={() => photoQueries.forEach((query) => void query.refetch())}
            className="inline-flex min-h-9 items-center justify-center rounded-full border border-border-default bg-card px-3.5 text-xs font-bold text-ink-primary hover:bg-surface cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Thử lại
          </button>
        </div>
      ) : photos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-default bg-surface/60 px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-card border border-border-subtle text-ink-secondary">
              <Camera className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="text-xs sm:text-sm font-medium text-ink-secondary">
              Hiện chưa có ảnh nào trong chuyến đi này. Hãy tải lên khoảnh khắc đầu tiên cùng nhóm!
            </p>
          </div>

          <Link
            to={`/trips/${ongoingTrip.id}`}
            className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-full bg-card border border-border-default px-4 text-xs font-bold text-ink-primary hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Tải ảnh ngay
          </Link>
        </div>
      ) : (
        <div className="flex flex-wrap gap-x-2.5 gap-y-4 sm:gap-2.5 pb-1">
          {visiblePhotos.map((photo, index) => {
            const isSeen = Boolean(seenIds[photo.id]);
            const isLastOverflow = index === MAX_VISIBLE_CARDS - 1 && overflowCount > 0;
            const isFailed = Boolean(failedIds[photo.id]);

            return (
              <button
                key={photo.id}
                type="button"
                onClick={(e) => openPhotoAt(index, e.currentTarget)}
                aria-label={`Xem ảnh của ${photo.uploaderName} tại ${photo.activityTitle}`}
                className="group relative w-[84px] h-[112px] shrink-0 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-2xl"
              >
                {/* Outer Ring: Solid Coral when unseen, muted gray when seen */}
                <div
                  className={`h-full w-full rounded-2xl p-0.5 transition-transform duration-200 group-hover:-translate-y-0.5 ${
                    isSeen ? 'bg-border-default' : 'bg-primary shadow-xs'
                  }`}
                >
                  {/* White inner gap like story ring */}
                  <div className="h-full w-full rounded-[14px] bg-card p-0.5">
                    <div className="relative h-full w-full overflow-hidden rounded-xl bg-surface">
                      {isFailed ? (
                        <div className="flex h-full w-full items-center justify-center text-ink-muted">
                          <Camera className="h-5 w-5" aria-hidden="true" />
                        </div>
                      ) : (
                        <img
                          src={photo.downloadUrl}
                          alt={photo.caption || `Ảnh tại ${photo.activityTitle}`}
                          onError={() =>
                            setFailedIds((prev) => ({ ...prev, [photo.id]: true }))
                          }
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      )}

                      {isLastOverflow && (
                        <div className="absolute inset-0 z-[2] flex items-center justify-center bg-ink-primary/60 backdrop-blur-[1px]">
                          <span className="text-sm font-extrabold text-white tabular-nums">
                            +{overflowCount} ảnh
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Uploader Avatar anchored at bottom edge */}
                <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 z-10">
                  <Avatar
                    src={photo.uploaderAvatar}
                    name={photo.uploaderName}
                    size="sm"
                    className="ring-2 ring-white shadow-sm"
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Story-Style Photo Viewer Modal */}
      {selectedPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh chuyến đi"
          onClick={closeModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-primary/65 p-4 sm:p-6 backdrop-blur-sm"
        >
          <div
            ref={dialogRef}
            onClick={(e) => e.stopPropagation()}
            className="relative flex items-center justify-center gap-3 sm:gap-5 w-full max-w-[540px]"
          >
            {/* Left Prev Button (outside story card) */}
            {photos.length > 1 && (
              <button
                type="button"
                disabled={selectedIndex === 0}
                onClick={() =>
                  setSelectedIndex((prev) => {
                    if (prev === null || prev <= 0) return prev;
                    const next = prev - 1;
                    markAsSeen(photos[next]?.id);
                    return next;
                  })
                }
                aria-label="Ảnh trước"
                className="hidden sm:inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-card/90 text-ink-primary shadow-lg hover:bg-card disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            )}

            {/* Vertical Story Card */}
            <div className="relative w-full max-w-[400px] h-[min(84vh,680px)] rounded-2xl overflow-hidden bg-[#1E1E1E] shadow-2xl flex flex-col">
              {/* Top Progress Bars + Author Header */}
              <div className="absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/75 via-black/35 to-transparent px-3.5 pt-2 pb-6">
                {photos.length > 1 && (
                  <div className="flex items-center gap-1 mb-1">
                    {photos.map((p, idx) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => openPhotoAt(idx)}
                        aria-label={`Xem ảnh ${idx + 1}`}
                        className="flex-1 py-2 cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        <span className="block h-1 w-full rounded-full overflow-hidden bg-white/30">
                          <span
                            className={`block h-full rounded-full transition-all ${
                              idx <= (selectedIndex ?? 0) ? 'w-full bg-white' : 'w-0'
                            }`}
                          />
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      src={selectedPhoto.uploaderAvatar}
                      name={selectedPhoto.uploaderName}
                      size="sm"
                      className="ring-2 ring-white/80 shrink-0"
                    />
                    <div className="min-w-0 text-left">
                      <div className="truncate text-sm font-bold text-white leading-tight">
                        {selectedPhoto.uploaderName}
                      </div>
                      <div className="truncate text-[11px] text-white/80">
                        {selectedPhoto.activityTitle} ·{' '}
                        <time dateTime={selectedPhoto.createdAt}>
                          {new Date(selectedPhoto.createdAt).toLocaleString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                            day: '2-digit',
                            month: '2-digit',
                          })}
                        </time>
                      </div>
                    </div>
                  </div>

                  <button
                    ref={closeButtonRef}
                    type="button"
                    onClick={closeModal}
                    aria-label="Đóng trình xem ảnh"
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-black/35 text-white hover:bg-black/55 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Full Uncropped Image Stage */}
              <div className="relative flex-1 flex items-center justify-center overflow-hidden">
                <img
                  src={selectedPhoto.downloadUrl}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-xl"
                />
                <img
                  src={selectedPhoto.downloadUrl}
                  alt={selectedPhoto.caption || `Ảnh tại ${selectedPhoto.activityTitle}`}
                  className="relative z-10 max-h-full w-full object-contain"
                />

                {/* Mobile Prev/Next Tap Buttons */}
                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      disabled={selectedIndex === 0}
                      onClick={() =>
                        setSelectedIndex((prev) => {
                          if (prev === null || prev <= 0) return prev;
                          const next = prev - 1;
                          markAsSeen(photos[next]?.id);
                          return next;
                        })
                      }
                      aria-label="Ảnh trước"
                      className="sm:hidden absolute left-2 z-20 inline-flex size-11 items-center justify-center rounded-full bg-black/45 text-white disabled:opacity-30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={selectedIndex === photos.length - 1}
                      onClick={() =>
                        setSelectedIndex((prev) => {
                          if (prev === null || prev + 1 >= photos.length) return prev;
                          const next = prev + 1;
                          markAsSeen(photos[next]?.id);
                          return next;
                        })
                      }
                      aria-label="Ảnh tiếp theo"
                      className="sm:hidden absolute right-2 z-20 inline-flex size-11 items-center justify-center rounded-full bg-black/45 text-white disabled:opacity-30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>

              {/* Subtle Bottom Caption (no comments or reactions) */}
              {selectedPhoto.caption && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-4 pt-8 pb-4 text-left">
                  <p className="text-xs sm:text-sm font-medium text-white leading-relaxed line-clamp-3">
                    {selectedPhoto.caption}
                  </p>
                </div>
              )}
            </div>

            {/* Right Next Button (outside story card) */}
            {photos.length > 1 && (
              <button
                type="button"
                disabled={selectedIndex === photos.length - 1}
                onClick={() =>
                  setSelectedIndex((prev) => {
                    if (prev === null || prev + 1 >= photos.length) return prev;
                    const next = prev + 1;
                    markAsSeen(photos[next]?.id);
                    return next;
                  })
                }
                aria-label="Ảnh tiếp theo"
                className="hidden sm:inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-card/90 text-ink-primary shadow-lg hover:bg-card disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
