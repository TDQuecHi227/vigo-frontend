import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { ImagePlus, Loader2, UploadCloud, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { usePhotoActions } from '../hooks/usePhotos';
import { MAX_PHOTO_CAPTION, PHOTO_ACCEPT, formatPhotoSize, photoErrorMessage, validatePhotoFile } from '../utils/photoRules';

export function PhotoUploadForm({ tripId, itemId, disabled = false, onBusyChange }: { tripId: string; itemId: string; disabled?: boolean; onBusyChange: (busy: boolean) => void }) {
  const id = useId();
  const { upload } = usePhotoActions(tripId, itemId);
  const [selection, setSelection] = useState<{ file: File; url: string } | null>(null);
  const [caption, setCaption] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [decoded, setDecoded] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const preview = useRef<string | null>(null);
  const controller = useRef<AbortController | null>(null);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; controller.current?.abort(); if (preview.current) URL.revokeObjectURL(preview.current); onBusyChange(false); };
  }, [onBusyChange]);
  function clear() {
    if (preview.current) URL.revokeObjectURL(preview.current);
    preview.current = null; setSelection(null); setDecoded(false); setError(null); setProgress(null); upload.reset();
    if (input.current) input.current.value = '';
  }
  function choose(files: File[]) {
    if (upload.isPending || disabled) return;
    if (files.length !== 1) { clear(); setError('Vui lòng chọn mỗi lần một ảnh.'); return; }
    const problem = validatePhotoFile(files[0]);
    if (problem) { clear(); setError(problem); return; }
    const url = URL.createObjectURL(files[0]);
    if (preview.current) URL.revokeObjectURL(preview.current);
    preview.current = url; setSelection({ file: files[0], url }); setDecoded(false); setError(null); setProgress(null); upload.reset();
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!selection || !decoded || upload.isPending || disabled) return;
    const problem = validatePhotoFile(selection.file);
    if (problem || caption.trim().length > MAX_PHOTO_CAPTION) { setError(problem || 'Chú thích không được vượt quá 500 ký tự.'); return; }
    controller.current = new AbortController(); setProgress(null); setError(null); onBusyChange(true);
    try {
      await upload.mutateAsync({ file: selection.file, caption: caption.trim(), signal: controller.current.signal, onProgress: (percent) => { if (active.current) setProgress(percent); } });
      if (active.current) { clear(); setCaption(''); toast.success('Đã tải ảnh lên album.'); }
    } catch { /* The mutation error is displayed with the selected file intact. */ }
    finally { if (active.current) onBusyChange(false); controller.current = null; }
  }
  return <form onSubmit={(event) => void submit(event)} aria-label="Tải ảnh cho hoạt động" className="space-y-4 rounded-2xl border border-border-default bg-white p-4 sm:p-5">
    <div><h3 className="text-base font-bold text-ink-primary">Thêm khoảnh khắc</h3><p className="mt-1 text-xs leading-5 text-ink-secondary">Chọn một ảnh JPEG, PNG hoặc WebP, tối đa 10 MB.</p></div>
    <fieldset disabled={upload.isPending || disabled} className="space-y-4">
      <input ref={input} id={`${id}-file`} type="file" tabIndex={-1} accept={PHOTO_ACCEPT} className="sr-only" aria-label="Chọn một ảnh JPEG, PNG hoặc WebP" onChange={(event) => { if (event.target.files?.length) choose(Array.from(event.target.files)); event.target.value = ''; }} />
      <div onDragOver={(event) => { if (!disabled && !upload.isPending && event.dataTransfer.types.includes('Files')) { event.preventDefault(); setOver(true); } }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false); }} onDrop={(event) => { event.preventDefault(); setOver(false); choose(Array.from(event.dataTransfer.files)); }} className={`rounded-xl border border-dashed p-4 text-center ${over ? 'border-primary bg-secondary-soft' : 'border-border-default bg-surface/50'}`}>
        <UploadCloud size={26} className="mx-auto text-ink-primary" /><p className="mt-2 text-sm font-semibold text-ink-primary">Kéo thả ảnh vào đây</p><Button variant="secondary" size="sm" className="mt-3" onClick={() => input.current?.click()}>Chọn ảnh từ thiết bị</Button>
      </div>
      {selection && <div className="flex items-start gap-3 rounded-xl border border-border-default p-3"><img src={selection.url} alt="Ảnh đang chọn để tải lên" className="size-20 shrink-0 rounded-lg bg-surface object-cover" onLoad={() => setDecoded(true)} onError={() => { setDecoded(false); setError('Không đọc được nội dung ảnh. Vui lòng chọn một ảnh khác.'); }} /><div className="min-w-0 flex-1"><p className="break-all text-xs font-semibold text-ink-primary">{selection.file.name}</p><p className="mt-1 text-xs text-ink-secondary">{formatPhotoSize(selection.file.size)}</p>{!decoded && !error && <p role="status" className="mt-2 text-xs text-ink-secondary">Đang đọc ảnh xem trước…</p>}</div><button type="button" aria-label="Bỏ ảnh đã chọn" className="grid size-10 shrink-0 place-items-center rounded-lg text-ink-secondary hover:bg-surface" onClick={clear}><X size={16} /></button></div>}
      <div><label htmlFor={`${id}-caption`} className="text-xs font-semibold text-ink-primary">Chú thích (tùy chọn)</label><textarea id={`${id}-caption`} value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={MAX_PHOTO_CAPTION} rows={2} placeholder="Một kỷ niệm đáng nhớ trong chuyến đi…" className="mt-2 block w-full min-w-0 resize-y rounded-xl border border-border-default bg-white p-3 text-sm text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" /><p className="mt-1 text-right text-[11px] text-ink-secondary">{caption.length}/{MAX_PHOTO_CAPTION}</p></div>
    </fieldset>
    {error && <p role="alert" className="text-xs leading-5 text-error">{error}</p>}
    {upload.isError && <ErrorAlert message={photoErrorMessage(upload.error)} />}
    {upload.isError && isAxiosError(upload.error) && !upload.error.response && <p className="text-xs leading-6 text-ink-secondary">Yêu cầu có thể đã tới máy chủ. Dùng “Làm mới album” để kiểm tra ảnh trước khi tải lại, tránh tạo bản trùng.</p>}
    {upload.isPending && <div role="status" aria-live="polite" className="space-y-2"><p className="flex items-center gap-2 text-xs text-ink-primary"><Loader2 size={14} className="animate-spin" />{progress === 100 ? 'Đã gửi dữ liệu, đang lưu ảnh…' : progress == null ? 'Đang gửi ảnh…' : `Đang gửi ảnh ${progress}%`}</p><progress aria-label="Tiến trình gửi ảnh" max={100} value={progress ?? undefined} className="h-2 w-full accent-primary" /></div>}
    <Button type="submit" size="sm" variant="cta" className="min-h-11" disabled={!selection || !decoded || disabled} isLoading={upload.isPending} leftIcon={<ImagePlus size={16} />}>Tải ảnh lên</Button>
  </form>;
}
