import { useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TemplateFilters } from '../components/TemplateFilters';
import { TemplateCard } from '../components/TemplateCard';
import { TemplateEmpty, TemplateError, TemplateLoading } from '../components/TemplateStates';
import { useTemplateSearch } from '../hooks/useTemplates';
import { filterSearchParams, parseTemplateSearch } from '../utils/templateFilters';

export default function TemplateLibraryPage() {
  const [params, setParams] = useSearchParams();
  const { values, request, error } = parseTemplateSearch(params);
  const query = useTemplateSearch(request, !error);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  function page(number: number) {
    const next = new URLSearchParams(params);
    if (number) next.set('page', String(number)); else next.delete('page');
    setParams(next);
    resultsHeading.current?.focus();
    resultsHeading.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  return <div className="space-y-7 pb-12">
    <header className="space-y-3"><Link to="/home" className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-coastal-slate hover:text-deep-teal"><ArrowLeft size={13} />Trang chủ</Link><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-deep-teal"><BookOpen size={15} />Khám phá ViGo</p><h1 className="text-3xl font-bold tracking-tight text-ink">Lịch trình mẫu</h1><p className="max-w-2xl text-base leading-7 text-coastal-slate">Chọn điểm đến, xem kế hoạch từng ngày và tạo chuyến đi riêng từ một lịch trình có sẵn.</p></header>
    <div className="grid items-start gap-6 lg:grid-cols-[272px_minmax(0,1fr)]">
      <TemplateFilters key={params.toString()} values={values} onApply={(next) => setParams(filterSearchParams(next))} onReset={() => setParams({})} />
      <section aria-label="Danh sách lịch trình mẫu" className="min-w-0 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 ref={resultsHeading} tabIndex={-1} className="scroll-mt-20 break-words text-lg font-bold text-ink">{values.destination.trim() ? `Khám phá ${values.destination.trim()}` : 'Những hành trình đang chờ bạn'}</h2><p aria-live="polite" className="text-xs text-coastal-slate">{!error && query.data ? `${query.data.page.totalElements} lịch trình` : ''}</p></div>
        {error ? <div className="space-y-3"><TemplateError error={new Error(error)} /><Button variant="secondary" onClick={() => setParams({})}>Đặt lại bộ lọc</Button></div>
          : query.isPending ? <TemplateLoading />
          : query.isError ? <TemplateError error={query.error} retry={() => void query.refetch()} />
          : query.data.content.length ? <><div className="grid gap-4 sm:grid-cols-2">{query.data.content.map((template) => <TemplateCard key={template.id} template={template} />)}</div><nav aria-label="Phân trang lịch trình" className="flex flex-wrap items-center justify-between gap-3 border-t border-border-warm pt-5"><Button size="sm" variant="secondary" disabled={request.page === 0} leftIcon={<ArrowLeft size={14} />} onClick={() => page(request.page - 1)}>Trang trước</Button><span className="text-xs text-coastal-slate">Trang {request.page + 1} / {query.data.page.totalPages}</span><Button size="sm" variant="secondary" disabled={request.page + 1 >= query.data.page.totalPages} rightIcon={<ArrowRight size={14} />} onClick={() => page(request.page + 1)}>Trang sau</Button></nav></>
          : <TemplateEmpty action={<Button variant="secondary" onClick={() => setParams({})}>Xem tất cả mẫu</Button>}>{request.page > 0 ? 'Trang này không còn kết quả. Quay lại danh sách để xem các lịch trình đang được xuất bản.' : 'Thử đổi điểm đến hoặc nới khoảng số ngày, ngân sách. Các mẫu mới sẽ xuất hiện sau khi được xuất bản.'}</TemplateEmpty>}
      </section>
    </div>
  </div>;
}
