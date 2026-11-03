import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTrips } from '../hooks/useTrips';
import { TripInvitationCard } from '../components/TripInvitationCard';
import { Button } from '@/components/ui/Button';
import { toast } from 'sonner';
import { Compass, ArrowLeft } from 'lucide-react';

export default function TripInvitationPage() {
  const { invitationCode } = useParams<{ invitationCode: string }>();
  const navigate = useNavigate();
  const { data, isLoading } = useTrips();

  const allTrips = data?.content || [];
  const currentTrip = allTrips[0];

  const handleAccept = () => {
    toast.success('Chào mừng bạn đến với chuyến đi!', {
      description: `Bạn đã tham gia thành công chuyến đi "${currentTrip?.name}".`,
    });
    if (currentTrip) {
      navigate(`/trips/${currentTrip.id}`);
    } else {
      navigate('/dashboard');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-3">
          <Compass className="h-8 w-8 text-[#FF6500] animate-spin" />
          <p className="text-sm font-medium text-slate-500">Đang tải thông tin lời mời...</p>
        </div>
      </div>
    );
  }

  if (!currentTrip) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#F8FAFC] px-4 text-center">
        <div className="max-w-md bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-[#FF6500]">
            <Compass className="h-7 w-7 text-[#FF6500]" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Không tìm thấy chuyến đi</h2>
          <p className="text-xs text-slate-500">
            Mã lời mời {invitationCode ? `"${invitationCode}"` : ''} không tồn tại hoặc chuyến đi đã kết thúc.
          </p>
          <Link to="/dashboard">
            <Button variant="primary" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Về Bảng Điều Khiển
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center py-12 px-4 sm:px-6">
      <div className="w-full max-w-xl space-y-4">
        <div className="text-center">
          <span className="text-xs font-bold text-orange-800 bg-orange-50 px-3 py-1 rounded-full border border-orange-200">
            Mã lời mời: {invitationCode || 'VIGO-FRIEND'}
          </span>
        </div>

        <TripInvitationCard
          trip={currentTrip}
          onAccept={handleAccept}
        />
      </div>
    </div>
  );
}
