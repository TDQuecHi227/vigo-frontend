export interface TripPhoto {
  id: string;
  tripId: string;
  itineraryItemId: string;
  uploaderUserId: string;
  downloadUrl: string;
  format: string;
  fileSizeBytes: number;
  width: number | null;
  height: number | null;
  caption: string;
  createdAt: string;
  downloadUrlExpiresAt: string;
}
export interface PhotoUpload {
  file: File;
  caption: string;
  signal?: AbortSignal;
  onProgress?: (percent: number | null) => void;
}
