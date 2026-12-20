import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Copy, MapPin, Route } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { useTemplateDetail } from '../hooks/useTemplates';
import { TemplateError, TemplateLoading } from '../components/TemplateStates';
import { CopyTemplateDialog } from '../components/CopyTemplateDialog';
import { TemplateItinerary } from '../components/TemplateItinerary';
import { activityCount, templateBudget } from '../utils/templatePresentation';

export default function TemplateDetailPage() {
  const { templateId = '' } = useParams();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  const query = useTemplateDetail(templateId);
  const from: unknown = location.state?.from;
  const back = typeof from === 'string' && (from === '/templates' || from.startsWith('/templates?')) ? from : '/templates';
  const close = () => { const next = new URLSearchParams(params); next.delete('copy'); setParams(next, { replace: true, state: location.state }); };
  function rememberReturn() { sessionStorage.setItem('vigo_post_login_redirect', `/templates/${encodeURIComponent(templateId)}?copy=1`); }
  if (query.isPending) return <div className="space-y-5 pb-10"><Link to={back} className="inline-flex min-h-10 items-center gap-1 text-sm text-ink-primary"><ArrowLeft size={14} />Thư viện mẫu</Link><TemplateLoading /></div>;
  if (query.isError) return <div className="mx-auto max-w-2xl space-y-5 py-8"><TemplateError error={query.error} retry={() => void query.refetch()} /><Link to={back} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-ink-primary"><ArrowLeft size={14} />Về thư viện mẫu</Link></div>;
  const template = query.data;
  return <div className="space-y-7 pb-14">
    <Link to={back} className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-ink-secondary hover:text-ink-primary"><ArrowLeft size={14} />Thư viện mẫu</Link>
    <header className="space-y-4"><p className="flex items-start gap-1 break-words text-sm font-semibold text-ink-primary"><MapPin size={15} />{template.destination}</p><h1 className="max-w-4xl break-words text-3xl font-bold leading-tight tracking-tight text-ink-primary sm:text-4xl">{template.name}</h1><p className="max-w-3xl whitespace-pre-wrap break-words text-base leading-7 text-ink-secondary">{template.description}</p><div className="flex flex-wrap gap-4 text-sm text-ink-secondary"><span className="inline-flex items-center gap-1"><CalendarDays size={15} />{template.durationDays} ngày</span><span className="inline-flex items-center gap-1"><Route size={15} />{activityCount(template)} hoạt động</span></div>{template.tags.length > 0 && <ul aria-label="Thẻ lịch trình" className="flex flex-wrap gap-2">{template.tags.map((tag) => <li key={tag} className="max-w-full break-words rounded-md bg-secondary-soft px-2.5 py-1 text-xs font-semibold text-ink-primary">#{tag}</li>)}</ul>}</header>
    <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_304px]">
      <TemplateItinerary template={template} />
      <aside className="order-first space-y-4 rounded-2xl border border-border-default bg-white p-5 lg:sticky lg:top-24 lg:order-last" aria-label="Tạo chuyến đi từ mẫu"><p className="text-xs text-ink-secondary">Ngân sách dự kiến cho chuyến đi</p><p className="break-words text-3xl font-bold tracking-tight text-ink-primary">{templateBudget(template.estimatedBudget)}</p><p className="text-sm leading-6 text-ink-secondary">Dùng lịch trình này làm điểm bắt đầu. Chọn ngày đi và tùy chỉnh cùng nhóm sau khi tạo.</p>
        {authenticated ? <Button variant="cta" size="sm" className="min-h-12 w-full text-sm" leftIcon={<Copy size={16} />} onClick={() => { const next = new URLSearchParams(params); next.set('copy', '1'); setParams(next, { replace: true, state: location.state }); }}>Dùng lịch trình này</Button> : <Link to="/login" onClick={rememberReturn} className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary px-4 text-center text-sm font-bold text-ink-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Đăng nhập để tạo chuyến đi</Link>}
        <p className="text-xs leading-5 text-ink-secondary">Chuyến đi mới có lịch trình riêng; chỉnh sửa của bạn không thay đổi mẫu gốc. Ngân sách là dự kiến, chưa phải chi phí thực tế.</p>
      </aside>
    </div>
    {authenticated && params.get('copy') === '1' && <CopyTemplateDialog key={template.id} template={template} onClose={close} />}
  </div>;
}
