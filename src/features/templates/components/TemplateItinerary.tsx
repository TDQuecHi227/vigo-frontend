import { useQuery } from '@tanstack/react-query';
import { Clock3, ExternalLink, MapPin } from 'lucide-react';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { placeApi } from '@/features/place/api/placeApi';
import type { ItineraryTemplate } from '../types/template.types';

function TemplatePlace({ placeId }: { placeId: string }) {
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  const query = useQuery({ queryKey: ['place', placeId], queryFn: () => placeApi.getPlaceById(placeId), enabled: authenticated, retry: false, staleTime: 300_000 });
  if (!authenticated) return <p className="mt-2 text-xs leading-5 text-ink-secondary">Hoạt động có địa điểm gợi ý. Đăng nhập để xem thông tin địa điểm.</p>;
  if (query.isPending) return <p role="status" className="mt-2 text-xs text-ink-secondary">Đang tải địa điểm…</p>;
  if (query.isError) return <p className="mt-2 text-xs leading-5 text-ink-secondary">Chưa tải được địa điểm. <button type="button" className="min-h-8 font-semibold text-ink-primary underline" onClick={() => void query.refetch()}>Thử lại</button></p>;
  const place = query.data;
  const coordinates = place.latitude != null && Number.isFinite(place.latitude) && Math.abs(place.latitude) <= 90 && place.longitude != null && Number.isFinite(place.longitude) && Math.abs(place.longitude) <= 180;
  const url = coordinates ? `https://www.google.com/maps/search/?${new URLSearchParams({ api: '1', query: `${place.latitude},${place.longitude}` })}` : undefined;
  return <div className="mt-3 rounded-lg bg-surface p-3 text-xs text-ink-secondary"><p className="flex items-start gap-1.5 font-semibold text-ink-primary"><MapPin size={13} className="mt-0.5 shrink-0" />{place.name}</p>{place.address && <p className="mt-1 leading-5">{place.address}</p>}{url && <a href={url} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-8 items-center gap-1 font-semibold text-ink-primary">Xem trên Google Maps<ExternalLink size={12} /></a>}</div>;
}
export function TemplateItinerary({ template }: { template: ItineraryTemplate }) {
  const days = [...template.days].sort((a, b) => a.dayNumber - b.dayNumber);
  return <section aria-label="Lịch trình theo ngày" className="space-y-7"><h2 className="text-xl font-bold text-ink-primary">Hành trình từng ngày</h2>
    <nav aria-label="Chuyển đến ngày" className="flex flex-wrap gap-2">{days.map((day) => <a key={day.dayNumber} href={`#template-day-${day.dayNumber}`} className="inline-flex min-h-10 items-center rounded-full border border-border-default bg-white px-4 text-xs font-semibold text-ink-primary hover:bg-surface">Ngày {day.dayNumber}</a>)}</nav>
    {days.map((day) => <section key={day.dayNumber} id={`template-day-${day.dayNumber}`} className="scroll-mt-24 space-y-3"><div className="flex items-center justify-between gap-3"><h3 className="text-lg font-bold text-ink-primary">Ngày {day.dayNumber}</h3><span className="text-xs text-ink-secondary">{day.activities.length} hoạt động</span></div>
      {day.activities.length ? <ol className="space-y-3">{[...day.activities].sort((a, b) => a.order - b.order).map((activity) => <li key={activity.order} className="rounded-2xl border border-border-default bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><h4 className="min-w-0 break-words text-base font-bold text-ink-primary">{activity.title}</h4><span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-surface px-2 py-1 text-xs font-semibold text-ink-secondary"><Clock3 size={12} />{activity.startTime} – {activity.endTime}</span></div>{activity.note && <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-ink-secondary">{activity.note}</p>}{activity.placeId && <TemplatePlace placeId={activity.placeId} />}</li>)}</ol> : <p className="rounded-xl border border-dashed border-border-default p-5 text-sm text-ink-secondary">Ngày tự do. Bạn có thể bổ sung hoạt động sau khi tạo chuyến đi.</p>}
    </section>)}
  </section>;
}
