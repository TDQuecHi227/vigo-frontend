import { isAxiosError } from 'axios';
import type { TripRole } from '@/features/trip/types/trip.types';
import type { TripPhoto } from '../types/photo.types';

export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const MAX_PHOTO_CAPTION = 500;
export const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp';
export const canUploadPhoto = (role?: TripRole) => role === 'ORGANIZER' || role === 'MEMBER';
export const canDeletePhoto = (role: TripRole | undefined, userId: string | undefined, photo: TripPhoto) => !!userId && (role === 'ORGANIZER' || (role === 'MEMBER' && photo.uploaderUserId === userId));
export function validatePhotoFile(file?: Pick<File, 'size' | 'type'> | null): string | null {
  if (!file || file.size <= 0) return 'Vui lòng chọn một ảnh có nội dung.';
  if (file.size > MAX_PHOTO_BYTES) return 'Ảnh không được vượt quá 10 MB.';
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type.toLowerCase())) return 'Chỉ chấp nhận ảnh JPEG, PNG hoặc WebP.';
  return null;
}
export function safePhotoUrl(value: string) {
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : undefined; } catch { return undefined; }
}
export function photoLinkExpiresSoon(photo: TripPhoto, now: number, margin = 15_000) {
  const expires = Date.parse(photo.downloadUrlExpiresAt);
  return !Number.isFinite(expires) || expires <= now + margin;
}
/** Keep a still-valid signed URL to avoid re-downloading every image on each poll. */
export function mergePhotoLinks(previous: TripPhoto[] | undefined, next: TripPhoto[], now: number): TripPhoto[] {
  const byId = new Map(previous?.map((photo) => [photo.id, photo]));
  return next.map((photo) => {
    const old = byId.get(photo.id);
    return old && old.tripId === photo.tripId && old.itineraryItemId === photo.itineraryItemId && old.uploaderUserId === photo.uploaderUserId && !photoLinkExpiresSoon(old, now, 45_000) && safePhotoUrl(old.downloadUrl)
      ? { ...photo, downloadUrl: old.downloadUrl, downloadUrlExpiresAt: old.downloadUrlExpiresAt } : photo;
  });
}
export function albumRefetchInterval(photos: TripPhoto[] | undefined, now: number) {
  const expiry = Math.min(...(photos || []).map((photo) => Date.parse(photo.downloadUrlExpiresAt)).filter(Number.isFinite));
  return Math.max(5000, Math.min(30_000, expiry - now - 45_000));
}
export function formatPhotoSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
export function photoErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    if (!error.response) return error.code === 'ECONNABORTED' ? 'Tải ảnh mất quá nhiều thời gian. Hãy làm mới album để kiểm tra trước khi gửi lại.' : 'Chưa kết nối được với máy chủ. Hãy làm mới album để kiểm tra trước khi thử lại.';
    if (error.response.status === 403) return 'Bạn không có quyền thực hiện thao tác này hoặc quyền thành viên đã thay đổi.';
    if (error.response.status === 404) return 'Không tìm thấy ảnh hoặc hoạt động. Dữ liệu có thể đã bị xóa.';
    if (error.response.status === 413) return 'Ảnh hoặc yêu cầu tải lên vượt giới hạn 10 MB của máy chủ. Vui lòng chọn ảnh nhỏ hơn.';
    if (error.response.status === 415) return 'Máy chủ chỉ chấp nhận ảnh JPEG, PNG hoặc WebP.';
    if (error.response.status === 429) return 'Có quá nhiều yêu cầu. Vui lòng thử lại sau một lúc.';
    const message = error.response.data?.message || error.response.data?.detail;
    return typeof message === 'string' && message.trim() ? message : 'Chưa thể xử lý album ảnh. Vui lòng thử lại.';
  }
  return error instanceof Error ? error.message : 'Chưa thể xử lý album ảnh. Vui lòng thử lại.';
}
