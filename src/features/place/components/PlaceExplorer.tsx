import { Compass, Search } from 'lucide-react';

export function PlaceExplorer({ destination, onOpen }: { destination: string; onOpen: () => void }) {
  return <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-orange-50/40 p-4">
    <div className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-orange-700"><Compass size={21} /></span><div><h2 className="text-sm font-bold text-slate-900">Khám phá quanh {destination || 'chuyến đi'}</h2><p className="mt-1 text-xs leading-5 text-slate-500">Tìm điểm đến, xem trên bản đồ và cùng nhóm đề xuất.</p></div></div>
    <button type="button" onClick={onOpen} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-slate-900 px-4 text-xs font-bold text-white hover:bg-black"><Search size={15} />Tìm địa điểm</button>
  </section>;
}
