interface Feature { getProperty: (name: string) => unknown }
interface DataLayer {
  addGeoJson: (data: unknown) => void;
  setStyle: (style: (feature: Feature) => Record<string, unknown>) => void;
  addListener: (event: string, listener: (event: { feature: Feature }) => void) => { remove: () => void };
}
export interface MapInstance { data: DataLayer; fitBounds: (bounds: unknown, padding?: number) => void }
export interface MapsSdk {
  Map: new (element: HTMLElement, options: Record<string, unknown>) => MapInstance;
  LatLngBounds: new () => { extend: (point: { lat: number; lng: number }) => void };
  event: { clearInstanceListeners: (instance: unknown) => void };
}
type MapsWindow = Window & { google?: { maps?: MapsSdk }; __vigoMapsReady?: () => void; gm_authFailure?: () => void };
let pending: Promise<MapsSdk> | undefined;
export function loadGoogleMaps(key: string): Promise<MapsSdk> {
  const host = window as MapsWindow;
  if (host.google?.maps?.Map) return Promise.resolve(host.google.maps);
  if (pending) return pending;
  pending = new Promise<MapsSdk>((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => { clearTimeout(timer); script.remove(); pending = undefined; reject(new Error('Không thể tải bản đồ.')); };
    const timer = setTimeout(fail, 20_000);
    host.__vigoMapsReady = () => { clearTimeout(timer); if (host.google?.maps?.Map) resolve(host.google.maps); else fail(); };
    host.gm_authFailure = () => { fail(); window.dispatchEvent(new Event('vigo:maps:error')); };
    script.async = true;
    script.onerror = fail;
    script.src = `https://maps.googleapis.com/maps/api/js?${new URLSearchParams({ key, v: 'weekly', loading: 'async', callback: '__vigoMapsReady', language: 'vi', region: 'VN' })}`;
    document.head.appendChild(script);
  });
  return pending;
}
