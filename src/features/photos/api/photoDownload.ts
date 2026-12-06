import type { TripPhoto } from '../types/photo.types';
import { safePhotoUrl } from '../utils/photoRules';

/** Download the signed asset directly; never send the ViGo bearer token to Cloudinary. */
export async function fetchPhotoFile(photo: TripPhoto, signal?: AbortSignal): Promise<Blob> {
  const url = safePhotoUrl(photo.downloadUrl);
  if (!url) throw new Error('Liên kết ảnh không hợp lệ. Vui lòng làm mới album.');
  const response = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error('Chưa tải được tệp ảnh. Liên kết có thể đã hết hạn; hãy làm mới album.');
  const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (type && !['image/jpeg', 'image/png', 'image/webp', 'application/octet-stream'].includes(type)) throw new Error('Máy chủ chưa trả về tệp ảnh hợp lệ. Vui lòng làm mới album.');
  const blob = await response.blob();
  if (!blob.size) throw new Error('Tệp ảnh chưa có nội dung. Vui lòng thử lại.');
  return blob;
}
