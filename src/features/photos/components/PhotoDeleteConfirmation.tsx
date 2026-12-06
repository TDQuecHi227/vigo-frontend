import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import type { TripPhoto } from '../types/photo.types';

export function PhotoDeleteConfirmation({ photo, pending, onConfirm, onCancel }: { photo: TripPhoto; pending: boolean; onConfirm: () => void; onCancel: () => void }) {
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => { cancel.current?.focus(); cancel.current?.scrollIntoView({ block: 'nearest' }); }, [photo.id]);
  return <section role="alert" aria-label="Xác nhận xóa ảnh" className="space-y-3 rounded-xl border border-status-danger-border bg-status-danger-bg p-4 text-sm text-ink"><h3 className="font-bold">Xóa ảnh này khỏi album?</h3>{photo.caption && <p className="line-clamp-3 break-words leading-6">{photo.caption}</p>}<p className="text-xs leading-6 text-coastal-slate">Ảnh sẽ bị xóa khỏi hoạt động và kho lưu trữ. Bạn không thể hoàn tác thao tác này trên giao diện.</p><div className="flex flex-wrap gap-2"><Button ref={cancel} variant="secondary" size="sm" disabled={pending} onClick={onCancel}>Giữ lại ảnh</Button><Button variant="danger" size="sm" isLoading={pending} onClick={onConfirm}>Xóa ảnh</Button></div></section>;
}
