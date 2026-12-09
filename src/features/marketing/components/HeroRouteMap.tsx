import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MAP_STYLE_CONFIGS } from '@/features/trip-planner/constants/mapStyles';

interface HeroStop {
  order: number;
  name: string;
  coords: [number, number];
  bg: string;
}

const DALAT_STOPS: HeroStop[] = [
  {
    order: 1,
    name: 'Đồi Thiên Phúc Đức',
    coords: [11.9775, 108.4315],
    bg: '#D9363E',
  },
  {
    order: 2,
    name: 'Hồ Xuân Hương',
    coords: [11.9468, 108.4422],
    bg: '#007A70',
  },
  {
    order: 3,
    name: 'Cà phê Túi Mơ To',
    coords: [11.9562, 108.4728],
    bg: '#D9363E',
  },
];

export function HeroRouteMap() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const map = L.map(el, {
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: false,
      dragging: true,
      doubleClickZoom: false,
    });

    const primarySpec = MAP_STYLE_CONFIGS['google-standard'].primary;
    const fallbackSpec = MAP_STYLE_CONFIGS['google-standard'].fallback;

    const tileLayer = L.tileLayer(primarySpec.url, {
      maxZoom: primarySpec.maxZoom,
      subdomains: primarySpec.subdomains ?? ['0', '1', '2', '3'],
    }).addTo(map);

    let switchedToFallback = false;
    tileLayer.on('tileerror', () => {
      if (switchedToFallback) return;
      switchedToFallback = true;
      tileLayer.setUrl(fallbackSpec.url);
    });

    const latLngs = DALAT_STOPS.map((stop) => stop.coords);

    L.polyline(latLngs, {
      color: '#D9363E',
      weight: 3,
      dashArray: '6, 6',
      opacity: 0.9,
    }).addTo(map);

    DALAT_STOPS.forEach((stop) => {
      const icon = L.divIcon({
        className: 'vigo-hero-map-pin',
        html: `<div style="width:26px;height:26px;border-radius:9999px;background:${stop.bg};color:#FFFFFF;font-weight:700;font-size:11px;display:flex;align-items:center;justify-content:center;border:2px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.22);">${stop.order}</div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });

      L.marker(stop.coords, { icon })
        .bindTooltip(`${stop.order}. ${stop.name}`, {
          direction: 'top',
          offset: [0, -14],
        })
        .addTo(map);
    });

    const bounds = L.latLngBounds(latLngs);
    const isDesktop = window.innerWidth >= 640;
    map.fitBounds(bounds, {
      paddingTopLeft: isDesktop ? [40, 32] : [30, 30],
      paddingBottomRight: isDesktop ? [185, 88] : [30, 30],
      maxZoom: 14,
    });

    return () => {
      map.remove();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-label="Bản đồ lộ trình Đà Lạt gồm 3 điểm dừng"
      className="relative z-0 w-full h-[220px] sm:h-[300px] bg-surface"
    />
  );
}
