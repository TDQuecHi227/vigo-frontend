import { useMemo } from 'react';
import { useParams, useNavigate, useLocation, useSearchParams, Link } from 'react-router-dom';
import { usePreviewInvitation, useAcceptInvitation } from '../hooks/useTrips';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { TripInvitationCard } from '../components/TripInvitationCard';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { toast } from 'sonner';
import { Compass, ArrowLeft, AlertTriangle } from 'lucide-react';

function extractInvitationToken(
  hash: string,
  searchToken: string | null,
  paramCode?: string
): string | null {
  if (hash) {
    const cleanHash = hash.startsWith('#') ? hash.slice(1) : hash;
    const hashParams = new URLSearchParams(cleanHash);
    const hashToken = hashParams.get('token');
    if (hashToken) return hashToken.trim();
  }
  if (searchToken && searchToken.trim()) {
    return searchToken.trim();
  }
  if (paramCode && paramCode.trim()) {
    return paramCode.trim();
  }
  return null;
}

export default function TripInvitationPage() {
  const { invitationCode } = useParams<{ invitationCode: string }>();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const token = useMemo(
    () => extractInvitationToken(location.hash, searchParams.get('token'), invitationCode),
    [location.hash, searchParams, invitationCode]
  );

  const { data: preview, isLoading, isError } = usePreviewInvitation(token);
  const { mutate: acceptInvitation, isPending: isAccepting } = useAcceptInvitation();

  const handleAction = () => {
    if (!preview || !token) return;

    if (preview.alreadyMember) {
      navigate(`/trips/${preview.tripId}`, { replace: true });
      return;
    }

    if (!isAuthenticated) {
      const returnPath = `${location.pathname}${location.search}${location.hash}`;
      sessionStorage.setItem('vigo_post_login_redirect', returnPath);
      toast.info('Vui lòng đăng nhập để tham gia chuyến đi.');
      navigate('/login');
      return;
    }

    acceptInvitation(token, {
      onSuccess: (res) => {
        toast.success('Chào mừng bạn đến với chuyến đi!', {
          description: res.alreadyMember
            ? `Bạn đã là thành viên của "${res.tripName}".`
            : `Bạn đã tham gia thành công chuyến đi "${res.tripName}".`,
        });
        navigate(`/trips/${res.tripId}`, { replace: true });
      },
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen grid place-items-center bg-surface">
        <div className="flex flex-col items-center gap-3">
          <Compass className="h-8 w-8 text-primary animate-spin" />
          <p className="text-sm font-medium text-ink-secondary">Đang kiểm tra lời mời...</p>
        </div>
      </div>
    );
  }

  if (!token || isError || !preview) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center gap-6 bg-surface px-4 py-12 text-center">
        <BrandLogo to={isAuthenticated ? '/home' : '/'} />
        <div className="max-w-md w-full bg-card p-8 rounded-3xl border border-border-default shadow-sm space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-error-bg text-error">
            <AlertTriangle className="h-7 w-7 text-error" />
          </div>
          <h2 className="text-lg font-bold text-ink-primary">Lời mời không hợp lệ hoặc không tồn tại</h2>
          <p className="text-xs text-ink-secondary">
            Liên kết mời có thể đã bị sai, thu hồi hoặc chuyến đi không còn tồn tại.
          </p>
          <Link
            to={isAuthenticated ? '/home' : '/'}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold px-4 py-2 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{isAuthenticated ? 'Về Trang Chủ' : 'Về Trang Giới Thiệu'}</span>
          </Link>
        </div>
      </div>
    );
  }

  const isUnavailableStatus =
    preview.status === 'EXPIRED' ||
    preview.status === 'REVOKED' ||
    preview.status === 'CONSUMED';
  const isFull = !preview.alreadyMember && preview.memberCount >= preview.maxMembers;

  if (isUnavailableStatus) {
    const statusMessage =
      preview.status === 'REVOKED'
        ? 'Lời mời này đã bị thu hồi bởi thành viên chuyến đi.'
        : preview.status === 'CONSUMED'
          ? 'Lời mời này đã được sử dụng.'
          : 'Lời mời này đã hết hạn sử dụng.';

    return (
      <div className="min-h-screen flex flex-col justify-center items-center gap-6 bg-surface px-4 py-12 text-center">
        <BrandLogo to={isAuthenticated ? '/home' : '/'} />
        <div className="max-w-md w-full bg-card p-8 rounded-3xl border border-border-default shadow-sm space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-warning-bg text-warning">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-bold text-ink-primary">{preview.tripName}</h2>
          <p className="text-xs text-ink-secondary">{statusMessage} Vui lòng xin liên kết mời mới từ trưởng nhóm.</p>
          <Link
            to={isAuthenticated ? '/home' : '/'}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold px-4 py-2 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{isAuthenticated ? 'Về Trang Chủ' : 'Về Trang Giới Thiệu'}</span>
          </Link>
        </div>
      </div>
    );
  }

  const ctaLabel = preview.alreadyMember
    ? 'Mở Chuyến Đi Ngay'
    : isFull
      ? `Đã đủ tối đa ${preview.maxMembers} thành viên`
      : isAuthenticated
        ? 'Tham Gia Chuyến Đi Ngay'
        : 'Đăng Nhập Để Tham Gia';

  return (
    <div className="min-h-screen bg-surface flex flex-col justify-center items-center gap-6 py-12 px-4 sm:px-6">
      <BrandLogo to={isAuthenticated ? '/home' : '/'} />
      <div className="w-full max-w-xl space-y-4">
        <TripInvitationCard
          preview={preview}
          ctaLabel={ctaLabel}
          disabled={isFull}
          onAccept={handleAction}
          isLoading={isAccepting}
        />
      </div>
    </div>
  );
}
