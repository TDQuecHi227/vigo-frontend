import { useMemo } from 'react';
import { useParams, useNavigate, useLocation, useSearchParams, Link } from 'react-router-dom';
import { usePreviewInvitation, useAcceptInvitation } from '../hooks/useTrips';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { TripInvitationCard } from '../components/TripInvitationCard';
import { Button } from '@/components/ui/Button';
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
      <div className="min-h-screen grid place-items-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-3">
          <Compass className="h-8 w-8 text-[#FF6500] animate-spin" />
          <p className="text-sm font-medium text-slate-500">Đang kiểm tra lời mời...</p>
        </div>
      </div>
    );
  }

  if (!token || isError || !preview) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#F8FAFC] px-4 text-center">
        <div className="max-w-md bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-[#FF6500]">
            <AlertTriangle className="h-7 w-7 text-[#FF6500]" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Lời mời không hợp lệ hoặc không tồn tại</h2>
          <p className="text-xs text-slate-500">
            Liên kết mời có thể đã bị sai, thu hồi hoặc chuyến đi không còn tồn tại.
          </p>
          <Link to={isAuthenticated ? '/home' : '/'}>
            <Button variant="primary" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              {isAuthenticated ? 'Về Trang Chủ' : 'Về Trang Giới Thiệu'}
            </Button>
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
      <div className="min-h-screen grid place-items-center bg-[#F8FAFC] px-4 text-center">
        <div className="max-w-md bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">{preview.tripName}</h2>
          <p className="text-xs text-slate-500">{statusMessage} Vui lòng xin liên kết mời mới từ trưởng nhóm.</p>
          <Link to={isAuthenticated ? '/home' : '/'}>
            <Button variant="primary" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              {isAuthenticated ? 'Về Trang Chủ' : 'Về Trang Giới Thiệu'}
            </Button>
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
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center py-12 px-4 sm:px-6">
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
