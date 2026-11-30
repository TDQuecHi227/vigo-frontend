import React, { useEffect, useMemo, useRef, useState } from 'react';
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
} from 'lucide-react';
import type { ResolvedPlaceResponse } from '@/features/place/types/place.types';
import { itineraryApi } from '../api/itineraryApi';
import type { ItineraryDay, ItineraryItemResponse } from '../types/planner.types';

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
  placesById?: Record<string, ResolvedPlaceResponse>;
  defaultCenter?: { latitude: number; longitude: number };
  mapStyle?: MapStyleId;
}

interface MapStop {
  orderNumber: number;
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

function createPopupElement(stop: MapStop): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.className = 'text-xs space-y-1 min-w-[160px] max-w-[230px]';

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

export const InteractiveMapPreview: React.FC<InteractiveMapPreviewProps> = ({
  tripId,
  currentDay,
  placesById = {},
  defaultCenter,
  mapStyle = 'google-standard',
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const [vehicle, setVehicle] = useState<'car' | 'bike'>('car');

  const stops: MapStop[] = useMemo(() => {
    const items = [...(currentDay?.items || [])].sort(
      (a, b) => (a.order ?? 0) - (b.order ?? 0)
    );
    const resolvedStops: MapStop[] = [];
    items.forEach((item) => {
      if (!item.placeId) return;
      const place = placesById[item.placeId];
      if (place && isValidCoord(place.latitude, place.longitude)) {
        resolvedStops.push({
          orderNumber: resolvedStops.length + 1,
          item,
          place,
        });
      }
    });
    return resolvedStops;
  }, [currentDay?.items, placesById]);

  const stopKey = useMemo(
    () => stops.map((s) => `${s.item.id}:${s.place.id}`).join('|'),
    [stops]
  );

  const {
    data: routeData,
    isLoading: isRouteLoading,
    isError: isRouteError,
  } = useQuery({
    queryKey: ['itinerary-route', tripId, currentDay?.dayNumber, vehicle, stopKey],
    queryFn: () => itineraryApi.getDayRoute(tripId!, currentDay!.dayNumber, vehicle),
    enabled: Boolean(tripId && currentDay?.dayNumber && stops.length >= 2),
    retry: false,
    staleTime: 60_000,
  });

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

  const fitMapToContent = useMemo(
    () => () => {
      const map = mapRef.current;
      if (!map) return;

      const routeCoords: [number, number][] = (routeData?.polyline || [])
        .filter((p) => isValidCoord(p.latitude, p.longitude))
        .map((p) => [p.latitude, p.longitude]);
      const stopCoords: [number, number][] = stops.map((s) => [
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
    },
    [routeData?.polyline, stops, defaultCenter]
  );

  // Sync markers and route polyline
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    const routeCoords: [number, number][] = (routeData?.polyline || [])
      .filter((p) => isValidCoord(p.latitude, p.longitude))
      .map((p) => [p.latitude, p.longitude]);

    if (routeCoords.length >= 2) {
      L.polyline(routeCoords, {
        color: '#2563EB',
        weight: 4,
        opacity: 0.9,
      }).addTo(layerGroup);
    } else if (stops.length >= 2) {
      const directCoords: [number, number][] = stops.map((s) => [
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

    stops.forEach((stop) => {
      const icon = L.divIcon({
        className: 'vigo-map-marker',
        html: `<div style="width:28px;height:28px;border-radius:9999px;background:#2563EB;color:#fff;font-weight:700;font-size:12px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,0.25);">${stop.orderNumber}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -14],
      });

      const marker = L.marker([stop.place.latitude, stop.place.longitude], { icon });
      marker.bindPopup(createPopupElement(stop));
      marker.addTo(layerGroup);
    });

    fitMapToContent();
  }, [stops, routeData, fitMapToContent]);

  return (
    <div className="flex-1 p-3 flex flex-col h-full bg-slate-50 relative overflow-hidden select-none">
      <div className="flex-1 rounded-2xl border border-slate-200 relative overflow-hidden shadow-inner bg-slate-100">
        {/* Leaflet Map Container */}
        <div ref={mapContainerRef} className="w-full h-full min-h-[340px] z-0" />

        {/* Top Info & Vehicle Toggle */}
        <div className="absolute left-3 top-3 right-14 flex flex-wrap items-center gap-2 z-[400] pointer-events-none">
          <div className="bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded-xl shadow-sm text-[12px] font-bold text-slate-800 flex items-center gap-1.5 border border-slate-200/80 pointer-events-auto">
            <MapPin className="h-4 w-4 text-slate-700 shrink-0" />
            <span>
              {stops.length} điểm ({currentDay?.label || 'trong ngày'})
            </span>
          </div>

          {stops.length >= 2 && (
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
        <div className="absolute left-3 right-3 bottom-3 bg-white/95 backdrop-blur-sm px-3.5 py-2.5 rounded-xl shadow-md text-[12px] text-slate-700 flex items-center justify-between gap-2 border border-slate-200/80 z-[400]">
          <div className="flex items-center gap-2 min-w-0">
            {isRouteLoading ? (
              <Loader2 className="h-4 w-4 text-slate-700 animate-spin shrink-0" />
            ) : (
              <Navigation className="h-4 w-4 text-slate-700 shrink-0" />
            )}
            <span className="font-semibold text-slate-800 truncate">
              {stops.length === 0
                ? 'Chưa có địa điểm có tọa độ trong ngày này'
                : stops.length === 1
                  ? 'Thêm ít nhất 2 địa điểm để tính tuyến đường'
                  : isRouteLoading
                    ? 'Đang tính toán lộ trình Goong...'
                    : routeData && routeData.legs.length > 0
                      ? `${routeData.legs.length} chặng • ${formatDistance(
                          routeData.totalDistanceMeters
                        )} • ${formatDuration(routeData.totalDurationSeconds)}`
                      : isRouteError
                        ? 'Đang hiển thị đường nối trực tiếp'
                        : `${stops.length} điểm dừng sẵn sàng`}
            </span>
          </div>

          {routeData && routeData.legs.length > 0 && (
            <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md shrink-0">
              {vehicle === 'bike' ? 'Xe máy' : 'Ô tô'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
