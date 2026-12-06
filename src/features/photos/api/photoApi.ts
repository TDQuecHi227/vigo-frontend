import { axiosClient } from '@/lib/axiosClient';
import type { PhotoUpload, TripPhoto } from '../types/photo.types';

const albumPath = (tripId: string, itemId: string) => `/trips/${encodeURIComponent(tripId)}/itinerary/items/${encodeURIComponent(itemId)}/photos`;
export const photoApi = {
  async list(tripId: string, itemId: string, signal?: AbortSignal) {
    return (await axiosClient.get<TripPhoto[]>(albumPath(tripId, itemId), { signal })).data;
  },
  async upload(tripId: string, itemId: string, { file, caption, signal, onProgress }: PhotoUpload) {
    const data = new FormData();
    data.append('file', file);
    if (caption.trim()) data.append('caption', caption.trim());
    return (await axiosClient.post<TripPhoto>(albumPath(tripId, itemId), data, {
      // Let the browser add the multipart boundary instead of inheriting JSON.
      headers: { 'Content-Type': undefined }, timeout: 120_000, signal,
      onUploadProgress: (event) => onProgress?.(event.total ? Math.min(100, Math.round(event.loaded / event.total * 100)) : null),
    })).data;
  },
  async remove(tripId: string, itemId: string, photoId: string) {
    await axiosClient.delete(`${albumPath(tripId, itemId)}/${encodeURIComponent(photoId)}`);
  },
};
