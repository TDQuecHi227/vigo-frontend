import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPin, Search, ArrowRight, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { LoadingState, QueryError } from '@/components/feedback/QueryState';
import { placeApi } from '../api/placeApi';
import { placeKey } from '../hooks/usePlace';
import { useDebounced } from '../hooks/useDebounced';
import type { Destination, Place } from '../types/place.types';
import { safeExternalUrl } from '../lib/mapUrl';

export function PlaceSearch({ destination, canPropose, onPropose }: { destination: string; canPropose: boolean; onPropose: (place: Place) => void }) {
  const client = useQueryClient();
  const [areaText, setAreaText] = useState(destination);
  const [area, setArea] = useState<Destination | null>(null);
  const [text, setText] = useState('');
  const [offset, setOffset] = useState(0);
  const areaTerm = useDebounced(areaText);
  const term = useDebounced(text);
  const destinations = useQuery({ queryKey: ['place-destinations', areaTerm], queryFn: ({ signal }) => placeApi.destinations(areaTerm, signal), enabled: !area && areaTerm.trim().length >= 2, staleTime: 300_000 });
  const places = useQuery({ queryKey: ['place-search', area?.areaId, term, offset], queryFn: ({ signal }) => placeApi.search({ q: term, areaId: area!.areaId, offset }, signal), enabled: !!area, staleTime: 60_000 });
  const resolve = useMutation({ mutationFn: placeApi.resolve, onSuccess: (place) => { client.setQueryData(placeKey(place.id), place); onPropose(place); } });
  const attributions = [...new Map((places.data?.results || []).flatMap((result) => result.attributions || []).map((value) => [value.providerUri, value])).values()];
  return <section aria-label="Khám phá địa điểm" className="rounded-2xl border border-border-subtle bg-white p-4 sm:p-5">
    <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-base font-bold">Một điểm đến, nhiều trải nghiệm</h2><p className="mt-1 text-xs text-text-secondary">Tìm địa điểm và cùng nhau chọn nơi muốn đến.</p></div><Search size={19} className="shrink-0 text-brand-primary" /></div>
    <label className="block text-xs font-semibold">Khu vực tìm kiếm<input className="planner-field mt-2" value={areaText} onChange={(e) => { setAreaText(e.target.value); setArea(null); setOffset(0); }} placeholder="Đà Nẵng, Hội An…" /></label>
    {!area && destinations.isFetching && <p role="status" className="mt-2 text-xs text-text-secondary">Đang tìm khu vực…</p>}
    {!area && destinations.isError && <div className="mt-3"><QueryError error={destinations.error} retry={() => void destinations.refetch()} /></div>}
    {!area && destinations.data && <div className="mt-2 max-h-48 overflow-y-auto rounded-xl border border-border-subtle">{destinations.data.results.length ? destinations.data.results.map((value) => <button key={value.areaId} type="button" className="flex w-full items-start gap-2 border-b border-border-subtle p-3 text-left text-xs last:border-0 hover:bg-surface-muted" onClick={() => { setArea(value); setAreaText(value.name); setOffset(0); }}><MapPin size={15} className="shrink-0 text-brand-primary" /><span className="min-w-0"><span className="font-semibold">{value.name}</span><span className="mt-1 block text-text-secondary">{value.address}</span></span></button>) : <p className="p-3 text-xs text-text-secondary">Chưa tìm thấy khu vực phù hợp.</p>}</div>}
    {area && <><label className="mt-3 block text-xs font-semibold">Địa điểm hoặc trải nghiệm<input className="planner-field mt-2" value={text} onChange={(e) => { setText(e.target.value); setOffset(0); }} placeholder="Quán ăn, điểm tham quan, khách sạn…" /></label>
      {places.isPending ? <LoadingState label="Đang tìm địa điểm…" /> : places.isError ? <div className="mt-3"><QueryError error={places.error} retry={() => void places.refetch()} /></div> : <div className="mt-4 space-y-2">{places.data.results.map((place) => <article key={place.externalPlaceId} draggable={canPropose} onDragStart={(event) => { event.dataTransfer.setData('application/x-vigo-place', JSON.stringify({ externalPlaceId: place.externalPlaceId })); event.dataTransfer.effectAllowed = 'copy'; }} className="flex items-center gap-3 rounded-xl border border-border-subtle p-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-primary-light text-brand-primary"><MapPin size={18} /></span><div className="min-w-0 flex-1"><h3 className="text-xs font-bold">{place.name}</h3><p className="mt-1 line-clamp-2 text-[11px] leading-5 text-text-secondary">{place.address}</p></div>
        <Button size="icon" variant="secondary" disabled={!canPropose || resolve.isPending} aria-label={`Đề xuất ${place.name}`} title={canPropose ? 'Đề xuất cho hoạt động đã chọn' : 'Bạn chỉ có quyền xem'} onClick={() => resolve.mutate(place.externalPlaceId)}><Plus size={17} /></Button>
      </article>)}{!places.data.results.length && <p className="py-4 text-center text-xs text-text-secondary">Chưa có kết quả. Thử từ khóa hoặc khu vực khác.</p>}
      <div className="flex justify-between pt-2"><Button size="sm" variant="ghost" disabled={offset === 0 || places.isFetching} onClick={() => setOffset(Math.max(0, offset - 20))}>Trước</Button><Button size="sm" variant="ghost" disabled={places.data.nextOffset == null || places.isFetching} onClick={() => setOffset(places.data.nextOffset!)} rightIcon={<ArrowRight size={14} />}>Tiếp</Button></div></div>}
    </>}
    {resolve.isError && <div className="mt-3"><QueryError error={resolve.error} /></div>}
    {(attributions.length ? attributions : destinations.data?.attributions || []).map((value) => <p key={value.providerUri} className="mt-2 text-[10px] text-text-secondary">Dữ liệu: {safeExternalUrl(value.providerUri) ? <a href={safeExternalUrl(value.providerUri)} target="_blank" rel="noreferrer" className="underline">{value.provider}</a> : value.provider}</p>)}
  </section>;
}
