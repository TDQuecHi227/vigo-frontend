import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { useDayRoute } from '../hooks/useDayRoute';
import { routeMatches } from '../utils/routeStops';
import { hasCoordinates, placeMapUrl, type Coordinates } from '@/features/place/utils/placePresentation';
import { MAP_STYLE_CONFIGS, DAY_PIN_COLORS, type MapStyleId, type TileLayerSpec } from '../constants/mapStyles';
import { MapRouteSummary } from './MapRouteSummary';
import { MapStopList } from './MapStopList';
import { PlaceDetailDrawer } from './PlaceDetailDrawer';
import {
  Loader2,
  Navigation,
  ExternalLink,
  MapPin,
  ZoomIn,
  ZoomOut,
  LocateFixed,
  Car,
  Bike,
  CalendarDays,
  Search,
  X,
} from 'lucide-react';
import type { ResolvedPlaceResponse } from '@/features/place/types/place.types';
import type {
  FoodSuggestionItem,
  InspectedFoodSuggestion,
  ItineraryDay,
  ItineraryItemResponse,
  RouteResponse,
} from '../types/planner.types';

export interface MapControlsProps {
  routeError?: unknown; onRetryRoute?: () => void;
  previewPlace?: ResolvedPlaceResponse | null; onClearPreview?: () => void;
  onExplorePlaces?: () => void; onReloadPlaces?: () => void;
  inspectedFoodSuggestion?: InspectedFoodSuggestion | null;
  onCloseInspectedFoodSuggestion?: () => void;
  onQuickAddFoodSuggestion?: (
    item: ItineraryItemResponse,
    suggestion: FoodSuggestionItem
  ) => void;
  onProposeFoodSuggestionToVote?: (
    item: ItineraryItemResponse,
    suggestion: FoodSuggestionItem
  ) => void;
  attachingSuggestionKey?: string | null;
  canWriteItinerary?: boolean;
  onClearSelectedItem?: () => void;
  onOpenItemComments?: (itemId: string) => void;
}
interface InteractiveMapPreviewProps extends MapControlsProps {
  tripId?: string;
  currentDay?: ItineraryDay;
  allDays?: ItineraryDay[];
  placesById?: Record<string, ResolvedPlaceResponse>;
  defaultCenter?: { latitude: number; longitude: number };
  mapStyle?: MapStyleId;
  vehicle?: 'car' | 'bike';
  onVehicleChange?: (vehicle: 'car' | 'bike') => void;
  routeData?: RouteResponse | null;
  isRouteLoading?: boolean;
  isRouteError?: boolean;
  selectedItemId?: string | null;
  onSelectItem?: (itemId: string, dayId: string) => void;
}

export interface MapStop {
  orderNumber: number;
  dayId: string;
  dayNumber: number;
  dayLabel: string;
  color: string;
  item: ItineraryItemResponse;
  place: ResolvedPlaceResponse & Coordinates;
}

const VIETNAM_DEFAULT_CENTER: [number, number] = [16.0544, 108.2022];

function isValidCoord(lat?: number | null, lng?: number | null): boolean {
  return (
    typeof lat === 'number' &&
    Number.isFinite(lat) &&
    Math.abs(lat) <= 90 &&
    typeof lng === 'number' &&
    Number.isFinite(lng) &&
    Math.abs(lng) <= 180
  );
}

function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) return '0 m';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0 phút';
  const totalMinutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins} phút`;
  if (mins === 0) return `${hours} giờ`;
  return `${hours} giờ ${mins} phút`;
}

function buildGoogleMapsUrl(stops: MapStop[]): string | null {
  if (stops.length === 0) return null;
  if (stops.length === 1) {
    const { latitude, longitude } = stops[0].place;
    return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
  }
  const first = stops[0].place;
  const last = stops[stops.length - 1].place;
  const middle = stops.slice(1, -1).slice(0, 9);
  const params = new URLSearchParams({
    api: '1',
    origin: `${first.latitude},${first.longitude}`,
    destination: `${last.latitude},${last.longitude}`,
    travelmode: 'driving',
  });
  if (middle.length > 0) {
    params.set(
      'waypoints',
      middle.map((s) => `${s.place.latitude},${s.place.longitude}`).join('|')
    );
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

function buildMarkerIcon(stop: MapStop, isSelected: boolean): L.DivIcon {
  const size = isSelected ? 34 : 28;
  const borderColor = isSelected ? '#FF6500' : '#fff';
  const borderWidth = isSelected ? 3 : 2;
  const shadow = isSelected
    ? '0 0 0 4px rgba(255, 101, 0, 0.25), 0 6px 14px rgba(0,0,0,0.3)'
    : '0 4px 10px rgba(0,0,0,0.25)';

  return L.divIcon({
    className: 'vigo-map-marker',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${stop.color};color:#fff;font-weight:700;font-size:${isSelected ? 13 : 12}px;display:flex;align-items:center;justify-content:center;border:${borderWidth}px solid ${borderColor};box-shadow:${shadow};transition:all 0.15s ease;">${stop.orderNumber}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function createPopupElement(stop: MapStop, showDayBadge: boolean): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.className = 'text-xs space-y-1 min-w-[160px] max-w-[230px]';

  if (showDayBadge) {
    const dayBadge = document.createElement('div');
    dayBadge.className = 'text-[11px] font-bold uppercase tracking-wide';
    dayBadge.style.color = stop.color;
    dayBadge.textContent = stop.dayLabel;
    wrapper.appendChild(dayBadge);
  }

  const title = document.createElement('div');
  title.className = 'font-bold text-slate-900 leading-snug';
  title.textContent = `${stop.orderNumber}. ${stop.place.name || stop.item.title}`;
  wrapper.appendChild(title);

  if (stop.item.startTime || stop.item.endTime) {
    const time = document.createElement('div');
    time.className = 'text-[11px] font-semibold text-blue-600';
    time.textContent = `${stop.item.startTime || '--:--'} – ${stop.item.endTime || '--:--'}`;
    wrapper.appendChild(time);
  }

  if (stop.place.address) {
    const addr = document.createElement('div');
    addr.className = 'text-[11px] text-slate-500 leading-snug';
    addr.textContent = stop.place.address;
    wrapper.appendChild(addr);
  }

  return wrapper;
}

function extractDayStops(
  day: ItineraryDay,
  dayIndex: number,
  placesById: Record<string, ResolvedPlaceResponse>,
  color: string
): MapStop[] {
  const items = [...(day.items || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const resolvedStops: MapStop[] = [];
  const dayNum = day.dayNumber || dayIndex + 1;
  const dayLabel = day.label || `Ngày ${dayNum}`;

  items.forEach((item, index) => {
    if (!item.placeId) return;
    const place = placesById[item.placeId];
    if (place && hasCoordinates(place)) {
      resolvedStops.push({
        orderNumber: index + 1,
        dayId: day.id,
        dayNumber: dayNum,
        dayLabel,
        color,
        item,
        place,
      });
    }
  });

  return resolvedStops;
}

export const InteractiveMapPreview: React.FC<InteractiveMapPreviewProps> = ({
  tripId,
  currentDay,
  allDays,
  placesById = {},
  defaultCenter,
  mapStyle = 'google-standard',
  vehicle: controlledVehicle,
  onVehicleChange,
  routeData: externalRouteData,
  isRouteLoading: externalRouteLoading,
  isRouteError: externalRouteError,
  selectedItemId = null,
  onSelectItem,
  routeError: externalRouteErrorDetail, onRetryRoute, previewPlace, onClearPreview, onExplorePlaces, onReloadPlaces,
  inspectedFoodSuggestion = null,
  onCloseInspectedFoodSuggestion,
  onQuickAddFoodSuggestion,
  onProposeFoodSuggestionToVote,
  attachingSuggestionKey = null,
  canWriteItinerary = false,
  onClearSelectedItem,
  onOpenItemComments,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markersByItemIdRef = useRef<Map<string, { marker: L.Marker; stop: MapStop }>>(new Map());
  const selectedItemIdRef = useRef<string | null>(selectedItemId);
  const onSelectItemRef = useRef(onSelectItem);

  const [internalVehicle, setInternalVehicle] = useState<'car' | 'bike'>('car');
  const [mapScope, setMapScope] = useState<'day' | 'all'>('day');
  const [tileStatus, setTileStatus] = useState<'ready' | 'fallback' | 'error'>('ready');

  useEffect(() => {
    selectedItemIdRef.current = selectedItemId;
  }, [selectedItemId]);

  useEffect(() => {
    onSelectItemRef.current = onSelectItem;
  }, [onSelectItem]);

  const vehicle = controlledVehicle ?? internalVehicle;
  const setVehicle = (next: 'car' | 'bike') => {
    setInternalVehicle(next);
    onVehicleChange?.(next);
  };

  const dayStops: MapStop[] = useMemo(() => {
    if (!currentDay) return [];
    return extractDayStops(currentDay, (currentDay.dayNumber || 1) - 1, placesById, '#2563EB');
  }, [currentDay, placesById]);

  const allDaysStopsGrouped = useMemo(() => {
    const sourceDays = allDays && allDays.length > 0 ? allDays : currentDay ? [currentDay] : [];
    return sourceDays.map((day, index) => {
      const color = DAY_PIN_COLORS[index % DAY_PIN_COLORS.length];
      return {
        day,
        color,
        stops: extractDayStops(day, index, placesById, color),
      };
    });
  }, [allDays, currentDay, placesById]);

  const activeStops: MapStop[] = useMemo(() => {
    if (mapScope === 'all') {
      return allDaysStopsGrouped.flatMap((group) => group.stops);
    }
    return dayStops;
  }, [mapScope, allDaysStopsGrouped, dayStops]);

  const googleMapsUrl = useMemo(
    () => buildGoogleMapsUrl(mapScope === 'day' ? dayStops : activeStops),
    [mapScope, dayStops, activeStops]
  );

  const shouldUseInternalQuery = externalRouteData === undefined && externalRouteLoading === undefined;
  const routeQuery = useDayRoute(tripId, currentDay, vehicle, placesById, shouldUseInternalQuery && mapScope === 'day');
  const candidateRoute = shouldUseInternalQuery ? routeQuery.data : externalRouteData;
  const routeData = routeMatches(candidateRoute, currentDay, vehicle, placesById) ? candidateRoute : undefined;
  const isRouteLoading = shouldUseInternalQuery ? routeQuery.isFetching : Boolean(externalRouteLoading);
  const isRouteError = shouldUseInternalQuery ? routeQuery.isError : Boolean(externalRouteError);
  const routeError = shouldUseInternalQuery ? routeQuery.error : externalRouteErrorDetail;
  const retryRoute = shouldUseInternalQuery ? () => void routeQuery.refetch() : onRetryRoute;

  // Initialize Leaflet map once
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) return;

    const initialCenter: [number, number] =
      defaultCenter && isValidCoord(defaultCenter.latitude, defaultCenter.longitude)
        ? [defaultCenter.latitude, defaultCenter.longitude]
        : VIETNAM_DEFAULT_CENTER;

    const map = L.map(container, {
      center: initialCenter,
      zoom: defaultCenter ? 12 : 6,
      zoomControl: false,
      attributionControl: true,
    });

    const tileLayerGroup = L.layerGroup().addTo(map);
    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    tileLayerGroupRef.current = tileLayerGroup;
    layerGroupRef.current = layerGroup;

    const rafId = requestAnimationFrame(() => map.invalidateSize());

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerGroupRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync base tile layer with selected mapStyle
  useEffect(() => {
    const tileGroup = tileLayerGroupRef.current;
    if (!tileGroup) return;

    tileGroup.clearLayers();
    const config = MAP_STYLE_CONFIGS[mapStyle];
    let errorCount = 0;
    let switchedToFallback = false;

    const createTileLayer = (spec: TileLayerSpec) =>
      L.tileLayer(spec.url, {
        attribution: spec.attribution,
        maxZoom: spec.maxZoom,
        ...(spec.maxNativeZoom ? { maxNativeZoom: spec.maxNativeZoom } : {}),
        ...(spec.subdomains ? { subdomains: spec.subdomains } : {}),
      });

    const primaryLayer = createTileLayer(config.primary);
    primaryLayer.on('tileload', () => {
      errorCount = 0;
      setTileStatus('ready');
    });
    primaryLayer.on('tileerror', () => {
      errorCount += 1;
      if (!switchedToFallback && errorCount >= 3) {
        switchedToFallback = true;
        tileGroup.clearLayers();
        setTileStatus('fallback');
        const fallback = createTileLayer(config.fallback);
        fallback.on('tileerror', () => setTileStatus('error'));
        fallback.on('tileload', () => setTileStatus('fallback'));
        fallback.addTo(tileGroup);
      }
    });

    primaryLayer.addTo(tileGroup);
    if (config.overlay) {
      createTileLayer(config.overlay).addTo(tileGroup);
    }
    return () => { tileGroup.clearLayers(); };
  }, [mapStyle]);

  const fitMapToContent = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    if (previewPlace && hasCoordinates(previewPlace)) {
      map.setView([previewPlace.latitude, previewPlace.longitude], 14);
      return;
    }

    const routeCoords: [number, number][] =
      mapScope === 'day'
        ? (routeData?.polyline || [])
            .filter((p) => isValidCoord(p.latitude, p.longitude))
            .map((p) => [p.latitude, p.longitude])
        : [];

    const stopCoords: [number, number][] = activeStops.map((s) => [
      s.place.latitude,
      s.place.longitude,
    ]);

    const boundsPoints = routeCoords.length >= 2 ? routeCoords : stopCoords;
    if (boundsPoints.length >= 2) {
      map.fitBounds(L.latLngBounds(boundsPoints), {
        padding: [40, 40],
        maxZoom: 16,
      });
    } else if (stopCoords.length === 1) {
      map.setView(stopCoords[0], 14);
    } else if (
      defaultCenter &&
      isValidCoord(defaultCenter.latitude, defaultCenter.longitude)
    ) {
      map.setView([defaultCenter.latitude, defaultCenter.longitude], 12);
    } else {
      map.setView(VIETNAM_DEFAULT_CENTER, 6);
    }
  }, [mapScope, routeData?.polyline, activeStops, defaultCenter, previewPlace]);

  // Sync markers and route polyline
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    markersByItemIdRef.current.clear();

    if (mapScope === 'day') {
      const routeCoords: [number, number][] = (routeData?.polyline || [])
        .filter((p) => isValidCoord(p.latitude, p.longitude))
        .map((p) => [p.latitude, p.longitude]);

      if (routeCoords.length >= 2) {
        L.polyline(routeCoords, {
          color: '#2563EB',
          weight: 4,
          opacity: 0.9,
        }).addTo(layerGroup);
      } else if (dayStops.length >= 2) {
        const directCoords: [number, number][] = dayStops.map((s) => [
          s.place.latitude,
          s.place.longitude,
        ]);
        L.polyline(directCoords, {
          color: '#60A5FA',
          weight: 3,
          opacity: 0.8,
          dashArray: '6 6',
        }).addTo(layerGroup);
      }
    } else {
      allDaysStopsGrouped.forEach((group) => {
        if (group.stops.length >= 2) {
          const coords: [number, number][] = group.stops.map((s) => [
            s.place.latitude,
            s.place.longitude,
          ]);
          L.polyline(coords, {
            color: group.color,
            weight: 3,
            opacity: 0.75,
            dashArray: '6 6',
          }).addTo(layerGroup);
        }
      });
    }

    activeStops.forEach((stop) => {
      const isSelected = selectedItemIdRef.current === stop.item.id;
      const marker = L.marker([stop.place.latitude, stop.place.longitude], {
        title: `${stop.orderNumber}. ${stop.place.name || stop.item.title}`,
        alt: stop.place.name || stop.item.title,
        icon: buildMarkerIcon(stop, isSelected),
        zIndexOffset: isSelected ? 500 : 0,
      });
      marker.bindPopup(createPopupElement(stop, mapScope === 'all'));
      marker.on('click', () => {
        onSelectItemRef.current?.(stop.item.id, stop.dayId);
      });
      marker.addTo(layerGroup);
      markersByItemIdRef.current.set(stop.item.id, { marker, stop });
    });

    fitMapToContent();
  }, [mapScope, dayStops, allDaysStopsGrouped, activeStops, routeData, fitMapToContent]);

  // Highlight & pan to selected marker without resetting zoom/fitBounds
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersByItemIdRef.current.forEach(({ marker, stop }, itemId) => {
      const isSelected = itemId === selectedItemId;
      marker.setIcon(buildMarkerIcon(stop, isSelected));
      marker.setZIndexOffset(isSelected ? 500 : 0);
      if (isSelected) {
        map.panTo(marker.getLatLng(), { animate: true });
        marker.openPopup();
      }
    });
  }, [selectedItemId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !previewPlace || !hasCoordinates(previewPlace)) return;
    const label = document.createElement('div');
    label.textContent = `${previewPlace.name} · Xem trước, chưa thêm vào lịch trình`;
    const marker = L.marker([previewPlace.latitude, previewPlace.longitude], {
      title: previewPlace.name,
      alt: `Xem trước ${previewPlace.name}`,
      icon: L.divIcon({ className: 'vigo-preview-marker', html: '<span style="display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:#FF6500;color:white;border:3px solid white;font-weight:bold;box-shadow:0 0 0 4px #FF650040">?</span>', iconSize: [36, 36], iconAnchor: [18, 18] }),
      zIndexOffset: 1000,
    }).addTo(map).bindPopup(label).openPopup();
    map.setView([previewPlace.latitude, previewPlace.longitude], 14);
    return () => { marker.remove(); };
  }, [previewPlace]);

  const activeDaysWithStops = allDaysStopsGrouped.filter((g) => g.stops.length > 0);
  const selectedStop = useMemo(
    () => (selectedItemId ? activeStops.find((s) => s.item.id === selectedItemId) ?? null : null),
    [activeStops, selectedItemId]
  );
  const incomingLeg = useMemo(
    () => (selectedItemId ? routeData?.legs.find((l) => l.toItemId === selectedItemId) : undefined),
    [routeData?.legs, selectedItemId]
  );
  const hasDetailDrawer = Boolean(inspectedFoodSuggestion || selectedStop);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-3 bg-slate-50 relative">
      {tileStatus !== 'ready' && <p role="status" className="shrink-0 rounded-xl border border-slate-200 bg-white p-3 text-xs leading-6 text-slate-600">{tileStatus === 'fallback' ? 'Đang dùng nền bản đồ dự phòng. Điểm dừng và tuyến đường vẫn theo dữ liệu chuyến đi.' : 'Chưa tải được nền bản đồ. Bạn vẫn có thể xem các điểm dừng, thông tin tuyến và liên kết bản đồ bên dưới.'}</p>}
      {previewPlace && !inspectedFoodSuggestion && <div role="status" className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs"><div className="min-w-0 flex-1"><p className="break-words font-bold text-slate-800">{previewPlace.name}</p><p className="mt-1 leading-5 text-slate-600">Ghim xem trước · Chưa thêm vào lịch trình</p>{hasCoordinates(previewPlace) && <a className="mt-1 inline-block min-h-8 py-2 font-semibold text-orange-800" href={placeMapUrl(previewPlace)} target="_blank" rel="noreferrer">Mở Google Maps</a>}</div><button type="button" aria-label="Đóng ghim xem trước" className="grid size-10 shrink-0 place-items-center rounded-lg hover:bg-orange-100" onClick={onClearPreview}><X size={16} /></button></div>}
      <div className="min-h-80 flex-1 shrink-0 rounded-2xl border border-slate-200 relative overflow-hidden shadow-inner bg-slate-100">
        {/* Leaflet Map Container */}
        <div ref={mapContainerRef} className="w-full h-full min-h-80 z-0" aria-label="Bản đồ địa điểm của chuyến đi" />

        {/* Top Info, Scope Toggle & Vehicle Toggle */}
        <div className="absolute left-3 top-3 right-14 flex flex-wrap items-center gap-2 z-[400] pointer-events-none">
          {onExplorePlaces && <button type="button" onClick={onExplorePlaces} className="pointer-events-auto inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 px-3 text-xs font-semibold text-slate-700 shadow-sm"><Search size={14} />Tìm địa điểm</button>}
          <div className="bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded-xl shadow-sm text-[12px] font-bold text-slate-800 flex items-center gap-1.5 border border-slate-200/80 pointer-events-auto">
            <MapPin className="h-4 w-4 text-slate-700 shrink-0" />
            <span>
              {mapScope === 'all'
                ? `${activeStops.length} điểm (${activeDaysWithStops.length} ngày)`
                : `${dayStops.length} điểm (${currentDay?.label || 'trong ngày'})`}
            </span>
          </div>

          {allDays && allDays.length > 1 && (
            <div className="bg-white/95 backdrop-blur-sm p-0.5 rounded-xl shadow-sm border border-slate-200/80 flex items-center gap-0.5 pointer-events-auto">
              <button
                type="button"
                onClick={() => setMapScope('day')}
                aria-pressed={mapScope === 'day'}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  mapScope === 'day'
                    ? 'bg-primary text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Ngày này
              </button>
              <button
                type="button"
                onClick={() => setMapScope('all')}
                aria-pressed={mapScope === 'all'}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                  mapScope === 'all'
                    ? 'bg-primary text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <CalendarDays className="h-3 w-3" />
                <span>Tất cả ngày</span>
              </button>
            </div>
          )}

          {mapScope === 'day' && dayStops.length >= 2 && (
            <div className="bg-white/95 backdrop-blur-sm p-0.5 rounded-xl shadow-sm border border-slate-200/80 flex items-center gap-0.5 pointer-events-auto">
              <button
                type="button"
                onClick={() => setVehicle('car')}
                aria-pressed={vehicle === 'car'}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                  vehicle === 'car'
                    ? 'bg-primary text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
                title="Định tuyến ô tô"
              >
                <Car className="h-3 w-3" />
                <span>Ô tô</span>
              </button>
              <button
                type="button"
                onClick={() => setVehicle('bike')}
                aria-pressed={vehicle === 'bike'}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                  vehicle === 'bike'
                    ? 'bg-primary text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
                title="Định tuyến xe máy"
              >
                <Bike className="h-3 w-3" />
                <span>Xe máy</span>
              </button>
            </div>
          )}
        </div>

        {/* Map Floating Controls */}
        <div className="absolute right-3 top-3 flex flex-col gap-1.5 z-[400]">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            className="w-8 h-8 rounded-lg bg-white/95 hover:bg-white text-slate-700 shadow-sm border border-slate-200 flex items-center justify-center transition-all cursor-pointer"
            title="Phóng to"
            aria-label="Phóng to"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            className="w-8 h-8 rounded-lg bg-white/95 hover:bg-white text-slate-700 shadow-sm border border-slate-200 flex items-center justify-center transition-all cursor-pointer"
            title="Thu nhỏ"
            aria-label="Thu nhỏ"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={fitMapToContent}
            className="w-8 h-8 rounded-lg bg-white/95 hover:bg-white text-slate-700 shadow-sm border border-slate-200 flex items-center justify-center transition-all cursor-pointer"
            title="Căn giữa lộ trình"
            aria-label="Căn giữa lộ trình"
          >
            <LocateFixed className="h-4 w-4" />
          </button>
        </div>

        {/* Bottom Distance & Duration Summary Bar */}
        {!hasDetailDrawer && (
        <div className="absolute left-3 right-3 bottom-3 bg-white/95 backdrop-blur-sm px-3.5 py-2.5 rounded-xl shadow-md text-[12px] text-slate-700 flex flex-wrap items-center justify-between gap-2 border border-slate-200/80 z-[400]">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {mapScope === 'day' && isRouteLoading ? (
              <Loader2 className="h-4 w-4 text-slate-700 animate-spin shrink-0" />
            ) : (
              <Navigation className="h-4 w-4 text-slate-700 shrink-0" />
            )}

            {mapScope === 'all' ? (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {activeDaysWithStops.length === 0 ? (
                  <span className="font-semibold text-slate-800">
                    Chưa có địa điểm có tọa độ trong chuyến đi
                  </span>
                ) : (
                  activeDaysWithStops.map((g, idx) => (
                    <span
                      key={g.day.id}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 shrink-0"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: g.color }}
                      />
                      <span>
                        N{g.day.dayNumber || idx + 1} ({g.stops.length})
                      </span>
                    </span>
                  ))
                )}
              </div>
            ) : (
              <span className="font-semibold text-slate-800 truncate">
                {dayStops.length === 0
                  ? 'Chưa có địa điểm có tọa độ trong ngày này'
                  : dayStops.length === 1
                    ? 'Thêm ít nhất 2 địa điểm để tính tuyến đường'
                    : isRouteLoading
                      ? 'Đang tính toán lộ trình...'
                      : routeData && routeData.legs.length > 0
                        ? `${routeData.legs.length} chặng • ${formatDistance(
                            routeData.totalDistanceMeters
                          )} • ${formatDuration(routeData.totalDurationSeconds)}`
                        : isRouteError
                          ? 'Đang hiển thị đường nối trực tiếp'
                          : `${dayStops.length} điểm dừng sẵn sàng`}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {mapScope === 'day' && routeData && routeData.legs.length > 0 && (
              <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                {vehicle === 'bike' ? 'Xe máy' : 'Ô tô'}
              </span>
            )}

            {googleMapsUrl && (
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-ink-primary hover:text-secondary-hover bg-secondary-soft hover:bg-secondary-soft/80 border border-secondary/80 px-2.5 py-1 rounded-lg transition-colors"
                title="Mở chỉ đường trên Google Maps"
              >
                <span>Google Maps</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
        )}

        <PlaceDetailDrawer
          inspectedSuggestion={inspectedFoodSuggestion}
          selectedStop={selectedStop}
          incomingLeg={incomingLeg}
          canWrite={canWriteItinerary}
          attachingSuggestionKey={attachingSuggestionKey}
          onClose={() => {
            if (inspectedFoodSuggestion) {
              onCloseInspectedFoodSuggestion?.();
              onClearPreview?.();
            } else {
              onClearSelectedItem?.();
            }
          }}
          onQuickAddSuggestion={onQuickAddFoodSuggestion}
          onProposeSuggestionToVote={onProposeFoodSuggestionToVote}
          onOpenComments={onOpenItemComments}
        />
      </div>
      <MapRouteSummary scope={mapScope} stops={activeStops} route={routeData} loading={isRouteLoading} error={isRouteError ? routeError || new Error('Chưa tính được tuyến đường. Vui lòng thử lại.') : undefined} vehicle={vehicle} onRetry={retryRoute} />
      <MapStopList stops={activeStops} selectedItemId={selectedItemId} onSelect={onSelectItem} currentDay={currentDay} allDays={allDays} scope={mapScope} onReload={onReloadPlaces} />
    </div>
  );
};
