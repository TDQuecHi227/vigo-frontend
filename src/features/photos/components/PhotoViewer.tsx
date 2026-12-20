import { useEffect, useRef } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { TripPhoto } from '../types/photo.types';
import { formatPhotoSize } from '../utils/photoRules';
import { PhotoImage } from './PhotoImage';
import { PhotoDownload } from './PhotoDownload';

export function PhotoViewer({ photos, selectedId, activityTitle, now, canDelete, onSelect, onBack, onDelete, onRefresh, busy, author, imageEpoch }: {
  photos: TripPhoto[]; selectedId: string; activityTitle: string; now: number; canDelete: boolean;
  onSelect: (id: string) => void; onBack: () => void; onDelete: () => void; onRefresh: () => void; busy?: boolean; author: string; imageEpoch: number;
}) {
  const container = useRef<HTMLDivElement>(null);
  const index = photos.findIndex((photo) => photo.id === selectedId);
  const photo = photos[index];
  useEffect(() => { container.current?.focus(); }, [selectedId]);
  if (!photo) return null;
  function move(offset: number) { const next = photos[index + offset]; if (next && !busy) onSelect(next.id); }
  return <div ref={container} tabIndex={0} role="group" aria-label="Trình xem ảnh" className="space-y-4 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary" onKeyDown={(event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1); }
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); if (!busy) onBack(); }
  }}>
    <div className="flex flex-wrap items-center justify-between gap-2"><Button variant="ghost" size="sm" disabled={busy} onClick={onBack} leftIcon={<ArrowLeft size={14} />}>Về album</Button><div className="flex items-center gap-2"><Button variant="secondary" size="icon" aria-label="Ảnh trước" disabled={busy || index <= 0} onClick={() => move(-1)}><ChevronLeft size={18} /></Button><span role="status" className="text-xs text-ink-secondary">{index + 1} / {photos.length}</span><Button variant="secondary" size="icon" aria-label="Ảnh tiếp theo" disabled={busy || index + 1 >= photos.length} onClick={() => move(1)}><ChevronRight size={18} /></Button></div></div>
    <div className="overflow-hidden rounded-2xl bg-ink-primary p-2"><PhotoImage key={`${photo.downloadUrl}:${imageEpoch}`} photo={photo} now={now} alt={photo.caption || `Ảnh tại ${activityTitle}`} large /></div>
    <div className="space-y-2"><h3 className="text-sm font-bold text-ink-primary">{activityTitle}</h3>{photo.caption && <p className="whitespace-pre-wrap break-words text-sm leading-6 text-ink-primary">{photo.caption}</p>}<p className="text-xs leading-6 text-ink-secondary">{author} · <time dateTime={photo.createdAt}>{new Date(photo.createdAt).toLocaleString('vi-VN')}</time></p><p className="text-xs text-ink-secondary">{formatPhotoSize(photo.fileSizeBytes)} · {photo.format.toUpperCase()}{photo.width && photo.height ? ` · ${photo.width} × ${photo.height}` : ''}</p></div>
    <div className="flex flex-wrap items-center gap-2"><PhotoDownload key={photo.id} photo={photo} now={now} onRefresh={onRefresh} busy={busy} />{canDelete && <Button variant="ghost" size="sm" className="min-h-11 text-error" disabled={busy} onClick={onDelete} leftIcon={<Trash2 size={14} />}>Xóa ảnh</Button>}</div>
  </div>;
}
