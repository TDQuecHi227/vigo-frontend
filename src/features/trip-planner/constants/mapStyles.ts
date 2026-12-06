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

export const DAY_PIN_COLORS = [
  '#2563EB', // blue
  '#EA580C', // orange
  '#059669', // emerald
  '#7C3AED', // violet
  '#DB2777', // pink
  '#0891B2', // cyan
  '#CA8A04', // amber
] as const;

export interface TileLayerSpec {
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

export const MAP_STYLE_CONFIGS: Record<MapStyleId, MapStyleConfig> = {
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

