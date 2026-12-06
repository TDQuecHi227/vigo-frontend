import { Trash2 } from 'lucide-react';
import type { TripRole } from '@/features/trip/types/trip.types';
import type { TripPhoto } from '../types/photo.types';
import { canDeletePhoto } from '../utils/photoRules';
import { PhotoImage } from './PhotoImage';

export function PhotoGrid({ photos, now, userId, role, onView, onDelete, busy, imageEpoch }: {
  photos: TripPhoto[]; now: number; userId?: string; role?: TripRole; onView: (id: string) => void; onDelete: (id: string) => void; busy?: boolean; imageEpoch: number;
}) {
  return <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-label="Ảnh trong hoạt động">{photos.map((photo, index) => <li key={photo.id} className="min-w-0 overflow-hidden rounded-xl border border-border-warm bg-white">
    <button id={`album-photo-${photo.id}`} type="button" disabled={busy} onClick={() => onView(photo.id)} aria-label={`Xem ảnh ${index + 1}${photo.caption ? `: ${photo.caption}` : ''}`} className="group block w-full overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-deep-teal"><PhotoImage key={`${photo.downloadUrl}:${imageEpoch}`} photo={photo} now={now} alt={photo.caption || `Ảnh ${index + 1} của hoạt động`} /></button>
    <div className="space-y-2 p-3"><p className="line-clamp-2 break-words text-xs leading-5 text-ink">{photo.caption || `Ảnh ${index + 1}`}</p><div className="flex flex-wrap items-center justify-between gap-1"><span className="text-[10px] text-coastal-slate">{photo.uploaderUserId === userId ? 'Bạn' : 'Thành viên'}</span>{canDeletePhoto(role, userId, photo) && <button type="button" disabled={busy} onClick={() => onDelete(photo.id)} aria-label={`Xóa ảnh ${index + 1}`} className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-status-danger hover:bg-status-danger-bg"><Trash2 size={13} />Xóa</button>}</div></div>
  </li>)}</ul>;
}
