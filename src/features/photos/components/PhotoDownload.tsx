import { useEffect, useRef, useState } from 'react';
import { Download, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import type { TripPhoto } from '../types/photo.types';
import { fetchPhotoFile } from '../api/photoDownload';
import { photoLinkExpiresSoon, safePhotoUrl } from '../utils/photoRules';

export function PhotoDownload({ photo, now, onRefresh, busy }: { photo: TripPhoto; now: number; onRefresh: () => void; busy?: boolean }) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);
  const objectUrl = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const active = useRef(true);
  const url = safePhotoUrl(photo.downloadUrl);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; controller.current?.abort(); clearTimeout(timer.current); if (objectUrl.current) URL.revokeObjectURL(objectUrl.current); };
  }, [photo.id]);
  async function download() {
    if (downloading || busy) return;
    if (photoLinkExpiresSoon(photo, Date.now(), 5000)) { onRefresh(); return; }
    setError(null); setDownloading(true); controller.current = new AbortController();
    try {
      const blob = await fetchPhotoFile(photo, controller.current.signal);
      if (!active.current) return;
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
      clearTimeout(timer.current);
      const localUrl = URL.createObjectURL(blob); objectUrl.current = localUrl;
      const anchor = document.createElement('a'); anchor.href = localUrl;
      anchor.download = `vigo-photo-${photo.id}.${['jpg', 'jpeg', 'png', 'webp'].includes(photo.format) ? photo.format : 'jpg'}`;
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      timer.current = setTimeout(() => { URL.revokeObjectURL(localUrl); if (objectUrl.current === localUrl) objectUrl.current = null; }, 30_000);
    } catch (cause) {
      if (active.current && !controller.current?.signal.aborted) setError(cause instanceof Error && cause.name !== 'TypeError' ? cause.message : 'Trình duyệt chưa tải được tệp trực tiếp. Bạn có thể mở ảnh gốc để lưu.');
    } finally { if (active.current) setDownloading(false); }
  }
  const style = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border-default bg-white px-3 text-xs font-semibold text-ink-primary hover:bg-surface disabled:opacity-50';
  if (!url || photoLinkExpiresSoon(photo, now)) return <button type="button" disabled={busy} onClick={onRefresh} className={style}><RefreshCw size={14} />Làm mới liên kết tải</button>;
  return <div className="space-y-2"><button type="button" disabled={busy || downloading} onClick={() => void download()} className={style}>{downloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}{downloading ? 'Đang tải tệp…' : 'Tải xuống'}</button>{error && <div role="alert" className="max-w-sm text-xs leading-6 text-ink-secondary"><p>{error}</p><a href={url} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 font-semibold text-ink-primary underline">Mở ảnh gốc để lưu<ExternalLink size={12} /></a></div>}</div>;
}
