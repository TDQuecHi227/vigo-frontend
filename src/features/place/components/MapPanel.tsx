import { useEffect, useRef, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { MapPin, ExternalLink } from 'lucide-react';
import { env } from '@/config/env';
import { placeApi } from '../api/placeApi';
import { placeKey } from '../hooks/usePlace';
import { loadGoogleMaps, type MapInstance, type MapsSdk } from '../lib/googleMaps';
import { safeExternalUrl } from '../lib/mapUrl';
import type { ItineraryItemResponse } from '@/features/trip/types/trip.types';

interface Point { id: string; name: string; index: number; lat: number; lng: number }
export function MapPanel({ items, onSelect }: { items: ItineraryItemResponse[]; onSelect: (id: string) => void }) {
  const target = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(env.GOOGLE_MAPS_KEY ? 'loading' : 'error');
  const ordered = [...items].sort((a, b) => a.order - b.order);
  const located = ordered.filter((item) => item.placeId);
  const queries = useQueries({ queries: located.map((item) => ({ queryKey: placeKey(item.placeId!), queryFn: ({ signal }: { signal: AbortSignal }) => placeApi.get(item.placeId!, signal), staleTime: 600_000 })) });
  const points = located.flatMap((item, index): Point[] => {
    const place = queries[index].data?.place;
    return place && place.latitude != null && place.longitude != null && Number.isFinite(place.latitude) && Number.isFinite(place.longitude) ? [{ id: item.id, name: place.name, index: ordered.findIndex((value) => value.id === item.id) + 1, lat: place.latitude, lng: place.longitude }] : [];
  });
  const signature = JSON.stringify(points);
  useEffect(() => {
    if (!env.GOOGLE_MAPS_KEY || !target.current || signature === '[]') return;
    let active = true;
    let listener: { remove: () => void } | undefined;
    let sdk: MapsSdk | undefined;
    let map: MapInstance | undefined;
    const fail = () => { if (active) setStatus('error'); };
    window.addEventListener('vigo:maps:error', fail);
    void loadGoogleMaps(env.GOOGLE_MAPS_KEY).then((maps) => {
      if (!active || !target.current) return;
      sdk = maps;
      const values: Point[] = JSON.parse(signature);
      map = new maps.Map(target.current, { center: { lat: values[0].lat, lng: values[0].lng }, zoom: 14, mapTypeControl: false, streetViewControl: false, fullscreenControl: true });
      map.data.addGeoJson({ type: 'FeatureCollection', features: values.map((value) => ({ type: 'Feature', properties: { id: value.id, index: value.index, name: value.name }, geometry: { type: 'Point', coordinates: [value.lng, value.lat] } })) });
      map.data.setStyle((feature) => ({ title: String(feature.getProperty('name')), icon: { url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="36" height="40"><circle cx="18" cy="18" r="16" fill="#FF6500" stroke="white" stroke-width="3"/><text x="18" y="23" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="middle" fill="white">${Number(feature.getProperty('index'))}</text></svg>`)}` } }));
      listener = map.data.addListener('click', ({ feature }) => onSelect(String(feature.getProperty('id'))));
      if (values.length > 1) { const bounds = new maps.LatLngBounds(); values.forEach((value) => bounds.extend(value)); map.fitBounds(bounds, 36); }
      setStatus('ready');
    }).catch(fail);
    return () => { active = false; listener?.remove(); if (map) { sdk?.event.clearInstanceListeners(map); sdk?.event.clearInstanceListeners(map.data); } window.removeEventListener('vigo:maps:error', fail); };
  }, [signature, onSelect]);
  return <section aria-label="Bản đồ địa điểm theo ngày" className="space-y-4 p-4">
    <div><h2 className="text-sm font-bold">Những điểm dừng trong ngày</h2><p className="mt-1 text-xs leading-5 text-text-secondary">Chọn ghim hoặc địa điểm để xem hoạt động tương ứng.</p></div>
    {!located.length ? <div className="grid min-h-64 place-items-center rounded-2xl border border-dashed border-border-subtle p-6 text-center"><div><MapPin size={28} className="mx-auto text-text-secondary" /><p className="mt-3 text-xs leading-6 text-text-secondary">Chưa có địa điểm được chốt cho ngày này.</p></div></div> : <>
      {!!env.GOOGLE_MAPS_KEY && !!points.length && <div ref={target} className={`h-[360px] w-full rounded-2xl border border-border-subtle bg-surface-muted ${status === 'error' ? 'hidden' : ''}`} aria-label="Bản đồ tương tác" />}
      {status === 'loading' && points.length > 0 && <p role="status" className="text-xs text-text-secondary">Đang tải bản đồ…</p>}
      {status === 'error' && <p className="rounded-xl bg-white p-3 text-xs leading-6 text-text-secondary">Bản đồ tương tác hiện chưa khả dụng. Bạn vẫn có thể xem địa điểm theo danh sách bên dưới.</p>}
      {located.map((item, index) => { const query = queries[index]; return <div key={item.id} className="rounded-xl border border-border-subtle bg-white p-3"><button className="w-full text-left text-xs font-bold" onClick={() => onSelect(item.id)}>{ordered.findIndex((value) => value.id === item.id) + 1}. {query.data?.place.name || item.title}</button><p className="mt-1 text-[11px] leading-5 text-text-secondary">{query.isError ? 'Chưa tải được địa điểm.' : query.data?.place.address || 'Đang tải…'}</p>{safeExternalUrl(query.data?.place.mapUri) && <a href={safeExternalUrl(query.data?.place.mapUri)} target="_blank" rel="noreferrer" className="auth-link mt-2 inline-flex min-h-8 items-center gap-1 text-[11px]">Mở bản đồ <ExternalLink size={12} /></a>}{query.data?.place.attributions.map((value) => <p key={value.providerUri} className="mt-1 text-[10px] text-text-secondary">Dữ liệu: {value.provider}</p>)}</div>; })}
    </>}
  </section>;
}
