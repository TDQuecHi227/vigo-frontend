import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { useQuery } from '@tanstack/react-query';
import {
  MapPin,
  Navigation,
  ZoomIn,
  ZoomOut,
  LocateFixed,
  Car,
  Bike,
  Loader2,
  ExternalLink,
  CalendarDays,
} from 'lucide-react';
import type { ResolvedPlaceResponse } from '@/features/place/types/place.types';
import { itineraryApi } from '../api/itineraryApi';
import type { ItineraryDay, ItineraryItemResponse, RouteResponse } from '../types/planner.types';

export type MapStyleId = 'google-standard' | 'light' | 'dark' | 'satellite' | 'terrain';

export const MAP_STYLE_OPTIONS: ReadonlyArray<{
  id: MapStyleId;
  label: string;
  description: string;
  swatch: string;
}> = [
  {
    id: 'google-standard',
    label: 'Tiêu chuẩn',
    description: 'Google Maps sáng, rõ tên đường',
    swatch: '#60A5FA',
  },
  {
    id: 'light',
    label: 'Tối giản sáng',
    description: 'Nền sáng nhẹ, nổi bật lộ trình cam',
    swatch: '#E2E8F0',
  },
  {
    id: 'dark',
    label: 'Tông tối',
    description: 'Nền tối sang trọng, dịu mắt',
    swatch: '#1E293B',
  },
  {
    id: 'satellite',
    label: 'Vệ tinh',
    description: 'Ảnh vệ tinh kèm tên địa điểm',
    swatch: '#15803D',
  },
  {
    id: 'terrain',
    label: 'Địa hình',
    description: 'Hiển thị đồi núi và độ cao',
    swatch: '#84CC16',
  },
];

const DAY_PIN_COLORS = [
  '#2563EB', // blue
  '#EA580C', // orange
  '#059669', // emerald
  '#7C3AED', // violet
  '#DB2777', // pink
  '#0891B2', // cyan
  '#CA8A04', // amber
] as const;

interface TileLayerSpec {
  url: string;
  attribution: string;
  maxZoom: number;
  maxNativeZoom?: number;
  subdomains?: string[];
}

interface MapStyleConfig {
  primary: TileLayerSpec;
  overlay?: TileLayerSpec;
  fallback: TileLayerSpec;
}

const MAP_STYLE_CONFIGS: Record<MapStyleId, MapStyleConfig> = {
  'google-standard': {
    primary: {
      url: 'https://mt{s}.google.com/vt/lyrs=m&hl=vi&x={x}&y={y}&z={z}',
      attribution: '&copy; Google Maps',
      maxZoom: 20,
      subdomains: ['0', '1', '2', '3'],
    },
    fallback: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri',
      maxZoom: 19,
    },
  },
  light: {
    primary: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri',
      maxZoom: 19,
      maxNativeZoom: 16,
    },
    overlay: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri',
      maxZoom: 19,
      maxNativeZoom: 16,
    },
    fallback: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri',
      maxZoom: 19,
    },
  },
  dark: {
    primary: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri',
      maxZoom: 19,
      maxNativeZoom: 16,
    },
    overlay: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri',
      maxZoom: 19,
      maxNativeZoom: 16,
    },
    fallback: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri',
      maxZoom: 19,
    },
  },
  satellite: {
    primary: {
      url: 'https://mt{s}.google.com/vt/lyrs=y&hl=vi&x={x}&y={y}&z={z}',
      attribution: '&copy; Google Maps',
      maxZoom: 20,
      subdomains: ['0', '1', '2', '3'],
    },
    fallback: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri',
      maxZoom: 19,
    },
  },
  terrain: {
    primary: {
      url: 'https://mt{s}.google.com/vt/lyrs=p&hl=vi&x={x}&y={y}&z={z}',
      attribution: '&copy; Google Maps',
      maxZoom: 20,
      subdomains: ['0', '1', '2', '3'],
    },
    fallback: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri',
      maxZoom: 19,
    },
  },
};

interface InteractiveMapPreviewProps {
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

interface MapStop {
  orderNumber: number;
  dayId: string;
  dayNumber: number;
  dayLabel: string;
  color: string;
  item: ItineraryItemResponse;
  place: ResolvedPlaceResponse;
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
    dayBadge.className = 'text-[10px] font-bold uppercase tracking-wide';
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

  items.forEach((item) => {
    if (!item.placeId) return;
    const place = placesById[item.placeId];
    if (place && isValidCoord(place.latitude, place.longitude)) {
      resolvedStops.push({
        orderNumber: resolvedStops.length + 1,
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

  const stopKey = useMemo(
    () => dayStops.map((s) => `${s.item.id}:${s.place.id}`).join('|'),
    [dayStops]
  );

  const shouldUseInternalQuery = externalRouteData === undefined && externalRouteLoading === undefined;

  const {
    data: internalRouteData,
    isLoading: internalRouteLoading,
    isError: internalRouteError,
  } = useQuery({
    queryKey: ['itinerary-route', tripId, currentDay?.dayNumber, vehicle, stopKey],
    queryFn: () => itineraryApi.getDayRoute(tripId!, currentDay!.dayNumber, vehicle),
    enabled:
      shouldUseInternalQuery &&
      mapScope === 'day' &&
      Boolean(tripId && currentDay?.dayNumber && dayStops.length >= 2),
    retry: false,
    staleTime: 60_000,
  });

  const routeData = shouldUseInternalQuery ? internalRouteData : externalRouteData;
  const isRouteLoading = shouldUseInternalQuery ? internalRouteLoading : Boolean(externalRouteLoading);
  const isRouteError = shouldUseInternalQuery ? internalRouteError : Boolean(externalRouteError);

  const googleMapsUrl = useMemo(
    () => buildGoogleMapsUrl(mapScope === 'day' ? dayStops : activeStops),
    [mapScope, dayStops, activeStops]
  );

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
    });
    primaryLayer.on('tileerror', () => {
      errorCount += 1;
      if (!switchedToFallback && errorCount >= 3) {
        switchedToFallback = true;
        tileGroup.clearLayers();
        createTileLayer(config.fallback).addTo(tileGroup);
      }
    });

    primaryLayer.addTo(tileGroup);
    if (config.overlay) {
      createTileLayer(config.overlay).addTo(tileGroup);
    }
  }, [mapStyle]);

  const fitMapToContent = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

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
  }, [mapScope, routeData?.polyline, activeStops, defaultCenter]);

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

  const activeDaysWithStops = allDaysStopsGrouped.filter((g) => g.stops.length > 0);

  return (
    <div className="flex-1 p-3 flex flex-col h-full bg-slate-50 relative overflow-hidden select-none">
      <div className="flex-1 rounded-2xl border border-slate-200 relative overflow-hidden shadow-inner bg-slate-100">
        {/* Leaflet Map Container */}
        <div ref={mapContainerRef} className="w-full h-full min-h-[340px] z-0" />

        {/* Top Info, Scope Toggle & Vehicle Toggle */}
        <div className="absolute left-3 top-3 right-14 flex flex-wrap items-center gap-2 z-[400] pointer-events-none">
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
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  mapScope === 'day'
                    ? 'bg-[#FF6500] text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Ngày này
              </button>
              <button
                type="button"
                onClick={() => setMapScope('all')}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                  mapScope === 'all'
                    ? 'bg-[#FF6500] text-white'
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
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                  vehicle === 'car'
                    ? 'bg-slate-900 text-white'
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
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                  vehicle === 'bike'
                    ? 'bg-slate-900 text-white'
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
                      ? 'Đang tính toán lộ trình Goong...'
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
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF6500] hover:text-[#E55A00] bg-orange-50 hover:bg-orange-100/80 border border-orange-200/80 px-2.5 py-1 rounded-lg transition-colors"
                title="Mở chỉ đường trên Google Maps"
              >
                <span>Google Maps</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
