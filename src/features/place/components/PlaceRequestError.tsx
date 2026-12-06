import { AlertCircle, RefreshCw } from 'lucide-react';
import { placeErrorMessage } from '../utils/placePresentation';

export function PlaceRequestError({ error, retry }: { error: unknown; retry?: () => void }) {
  return <div role="alert" className="space-y-2 rounded-xl border border-orange-200 bg-orange-50/50 p-3 text-xs text-slate-700">
    <p className="flex items-start gap-2 leading-6"><AlertCircle size={16} className="mt-1 shrink-0 text-orange-700" />{placeErrorMessage(error)}</p>
    {retry && <button type="button" onClick={retry} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 font-semibold hover:bg-slate-50"><RefreshCw size={13} />Thử lại</button>}
  </div>;
}
