import { useState } from 'react';
import { Camera, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { useAuthStore } from '@/features/auth/stores/authStore';
import type { TripMemberResponse, TripRole } from '@/features/trip/types/trip.types';
import { usePhotoActions, usePhotoAlbum } from '../hooks/usePhotos';
import { canDeletePhoto, canUploadPhoto, photoErrorMessage } from '../utils/photoRules';
import { PhotoUploadForm } from './PhotoUploadForm';
import { PhotoGrid } from './PhotoGrid';
import { PhotoViewer } from './PhotoViewer';
import { PhotoDeleteConfirmation } from './PhotoDeleteConfirmation';

export default function ActivityPhotosModal({ tripId, itemId, activityTitle, dayLabel, role, members = [], onClose }: {
  tripId: string; itemId: string; activityTitle: string; dayLabel?: string; role?: TripRole; members?: TripMemberResponse[]; onClose: () => void;
}) {
  const user = useAuthStore((state) => state.user);
  const album = usePhotoAlbum(tripId, itemId);
  const { remove } = usePhotoActions(tripId, itemId);
  const [uploading, setUploading] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [imageEpoch, setImageEpoch] = useState(0);
  const photos = album.data || [];
  const selected = photos.find((photo) => photo.id === selectedId);
  const deleting = photos.find((photo) => photo.id === deleteId);
  const busy = uploading || remove.isPending;
  const author = selected?.uploaderUserId === user?.id ? 'Bạn' : members.find((member) => member.userId === selected?.uploaderUserId)?.displayName || 'Thành viên';
  async function refresh() { await album.refresh(); setImageEpoch((value) => value + 1); }
  async function confirmDelete() {
    if (!deleting || !canDeletePhoto(role, user?.id, deleting) || remove.isPending) return;
    try { await remove.mutateAsync(deleting.id); if (deleting.id === selectedId) setSelectedId(null); setDeleteId(null); toast.success('Đã xóa ảnh khỏi album.'); }
    catch { /* Keep the confirmation and show the API error. */ }
  }
  function back() {
    const previousId = selectedId; setSelectedId(null);
    requestAnimationFrame(() => document.getElementById(`album-photo-${previousId}`)?.focus());
  }
  return <Modal title="Ảnh của hoạt động" description={`${dayLabel ? `${dayLabel} · ` : ''}${activityTitle}`} maxWidth="xl" onClose={() => { if (!busy) onClose(); }}>
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2"><p aria-live="polite" className="text-sm font-semibold text-ink-primary">{album.isPending ? 'Đang mở album…' : album.isError ? 'Album chưa khả dụng' : `${photos.length} ảnh`}</p><Button variant="secondary" size="sm" disabled={busy || album.isFetching} onClick={() => void refresh()} leftIcon={<RefreshCw size={14} className={album.isFetching ? 'animate-spin' : ''} />}>Làm mới album</Button></div>
      {album.isPending ? <div role="status" aria-busy="true" className="grid animate-pulse grid-cols-2 gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((id) => <div key={id} className="aspect-square rounded-xl bg-secondary-soft" />)}</div>
        : album.isError ? <ErrorAlert message={photoErrorMessage(album.error)} onRetry={() => void refresh()} retrying={album.isFetching} />
        : <>
          {deleting && canDeletePhoto(role, user?.id, deleting) && <PhotoDeleteConfirmation photo={deleting} pending={remove.isPending} onConfirm={() => void confirmDelete()} onCancel={() => { setDeleteId(null); remove.reset(); }} />}
          {remove.isError && <ErrorAlert message={photoErrorMessage(remove.error)} />}
          {selected ? <PhotoViewer photos={photos} selectedId={selected.id} activityTitle={activityTitle} now={album.now} canDelete={canDeletePhoto(role, user?.id, selected)} onSelect={setSelectedId} onBack={back} onDelete={() => { setDeleteId(selected.id); remove.reset(); }} onRefresh={() => void refresh()} busy={busy || !!deleting} author={author} imageEpoch={imageEpoch} />
            : photos.length ? <PhotoGrid photos={photos} now={album.now} userId={user?.id} role={role} busy={busy || !!deleting} onView={setSelectedId} onDelete={(id) => { setDeleteId(id); remove.reset(); }} imageEpoch={imageEpoch} />
            : <div className="rounded-2xl border border-dashed border-border-default bg-surface/50 px-4 py-8 text-center"><Camera size={30} className="mx-auto text-ink-primary" /><h3 className="mt-3 text-base font-bold text-ink-primary">Chưa có ảnh cho hoạt động này</h3><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-ink-secondary">{canUploadPhoto(role) ? 'Lưu lại một khoảnh khắc của nhóm bằng ảnh đầu tiên.' : 'Ảnh do các thành viên chia sẻ sẽ xuất hiện tại đây.'}</p></div>}
        </>}
      {!selected && canUploadPhoto(role) && <PhotoUploadForm key={`${tripId}:${itemId}:${user?.id}`} tripId={tripId} itemId={itemId} disabled={album.isPending || album.isError || !!deleting || remove.isPending} onBusyChange={setUploading} />}
      {role === 'VIEWER' && <p className="rounded-xl bg-surface p-3 text-xs leading-6 text-ink-secondary">Bạn đang ở vai trò Người xem: bạn có thể xem và tải ảnh gốc, không thể tải lên hoặc xóa ảnh.</p>}
      <p className="text-[11px] leading-5 text-ink-secondary">Album được cập nhật khi đang mở. Liên kết ảnh sẽ được làm mới khi cần; nếu ảnh chưa hiển thị, hãy chọn “Làm mới album”.</p>
      {busy && <p role="status" className="text-xs text-ink-primary">Đang xử lý ảnh. Vui lòng đợi trước khi đóng album.</p>}
    </div>
  </Modal>;
}
