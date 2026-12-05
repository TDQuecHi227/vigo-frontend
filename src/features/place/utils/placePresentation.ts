import { isAxiosError } from 'axios';

export interface Coordinates { latitude: number; longitude: number }

export function hasCoordinates(value?: { latitude?: number | null; longitude?: number | null } | null): value is Coordinates {
  return typeof value?.latitude === 'number' && Number.isFinite(value.latitude) && Math.abs(value.latitude) <= 90
    && typeof value.longitude === 'number' && Number.isFinite(value.longitude) && Math.abs(value.longitude) <= 180;
}

export function placeErrorMessage(error: unknown): string {
  if (!isAxiosError(error)) return error instanceof Error ? error.message : 'Không thể tải địa điểm. Vui lòng thử lại.';
  const code = error.response?.data?.code;
  if (code === 'PLACES_NOT_CONFIGURED' || code === 'ROUTES_NOT_CONFIGURED') return 'Dịch vụ địa điểm và định tuyến chưa được bật trên máy chủ.';
  if (error.response?.status === 429) return 'Dịch vụ đang nhận nhiều yêu cầu. Vui lòng thử lại sau một lúc.';
  if (error.response?.status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (error.response?.status === 403) return 'Bạn không còn quyền xem dữ liệu này.';
  if (!error.response) return 'Chưa kết nối được với máy chủ. Kiểm tra mạng rồi thử lại.';
  return error.response.data?.message || error.response.data?.detail || 'Không thể tải dữ liệu địa điểm. Vui lòng thử lại.';
}

export function formatDistance(meters: number) {
  if (!Number.isFinite(meters) || meters < 0) return '—';
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}
export function formatDuration(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '—';
  if (seconds === 0) return '0 phút';
  const minutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours} giờ${minutes % 60 ? ` ${minutes % 60} phút` : ''}` : `${minutes} phút`;
}
export function placeMapUrl(point: Coordinates) {
  return `https://www.google.com/maps/search/?${new URLSearchParams({ api: '1', query: `${point.latitude},${point.longitude}` })}`;
}
