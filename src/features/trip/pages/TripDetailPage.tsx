import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTripById, useTripMembers } from '../hooks/useTrips';
import { TripMembersModal } from '../components/TripMembersModal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AvatarGroup } from '@/components/ui/AvatarGroup';
import { formatDateRange, formatDaysCount, formatVND } from '@/utils/formatters';
import {
  Compass,
  ArrowLeft,
  Calendar,
  MapPin,
  Wallet,
  Users,
  Vote,
  Map as MapIcon,
  DollarSign,
  Share2,
} from 'lucide-react';
import { toast } from 'sonner';

export default function TripDetailPage() {
  const { tripId } = useParams<{ tripId: string }>();
  const { data: trip, isLoading, isError } = useTripById(tripId || '');
  const { data: members = [] } = useTripMembers(tripId || '');
  const [isMembersModalOpen, setIsMembersModalOpen] = useState(false);

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.origin + `/invitations/VIGO-${tripId}`);
    toast.success('Đã sao chép link mời bạn bè!', {
      description: 'Gửi link này cho bạn bè để cùng tham gia chuyến đi.',
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] grid place-items-center">
        <div className="flex flex-col items-center gap-3">
          <Compass className="h-8 w-8 text-[#FF6500] animate-spin" />
          <p className="text-sm font-medium text-slate-500">Đang tải chi tiết chuyến đi...</p>
        </div>
      </div>
    );
  }

  if (isError || !trip) {
    return (
      <div className="min-h-[60vh] grid place-items-center text-center space-y-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-900">Không tìm thấy chuyến đi</h2>
          <p className="text-sm text-slate-500">Mã chuyến đi không tồn tại hoặc đã bị xóa.</p>
        </div>
        <Link to="/dashboard">
          <Button variant="primary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Quay lại bảng điều khiển
          </Button>
        </Link>
      </div>
    );
  }

  const allMembers = members.length > 0 ? members : (trip.members || []);
  const avatarUsers = allMembers.map((m) => ({
    id: m.userId,
    name: m.displayName || 'Thành viên',
    src: m.avatarUrl,
  }));

  return (
    <div className="space-y-8 text-left pb-16">
      {/* Top Navigation Bar */}
      <div className="flex items-center justify-between">
        <Link to="/dashboard">
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            className="text-xs text-slate-600 hover:text-slate-900"
          >
            Về trang chủ
          </Button>
        </Link>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsMembersModalOpen(true)}
            leftIcon={<Users className="h-4 w-4" />}
            className="text-xs"
          >
            Quản lý thành viên ({allMembers.length})
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleShare}
            leftIcon={<Share2 className="h-4 w-4" />}
            className="text-xs"
          >
            Mời bạn bè
          </Button>
        </div>
      </div>

      {/* Trip Header Banner */}
      <div className="relative overflow-hidden rounded-[28px] bg-slate-900 text-white border border-slate-800 shadow-xl">
        <div className="relative h-64 sm:h-80 w-full overflow-hidden">
          <img
            src={trip.coverUrl || 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=1200&auto=format&fit=crop&q=80'}
            alt={trip.name}
            className="h-full w-full object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/60 to-transparent" />

          {/* Details on cover */}
          <div className="absolute bottom-6 left-6 right-6 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="orange">{formatDaysCount(trip.startDate, trip.endDate)}</Badge>
              <Badge variant="black">Chuyến đi nhóm</Badge>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              {trip.name}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-300">
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-orange-400" />
                {trip.destination}
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-orange-400" />
                {formatDateRange(trip.startDate, trip.endDate)}
              </span>
              <span className="flex items-center gap-1.5">
                <Wallet className="h-4 w-4 text-orange-400" />
                {formatVND(trip.estimatedBudget)}
              </span>
            </div>
          </div>
        </div>

        {/* Member bar below image */}
        <div
          onClick={() => setIsMembersModalOpen(true)}
          className="flex items-center justify-between p-4 sm:p-5 bg-slate-900/90 border-t border-slate-800 cursor-pointer hover:bg-slate-800/90 transition-colors"
          title="Nhấn để quản lý thành viên"
        >
          <div className="flex items-center gap-3">
            <Users className="h-4 w-4 text-slate-400" />
            <span className="text-xs text-slate-300 font-medium">Thành viên tham gia ({allMembers.length}):</span>
            <AvatarGroup users={avatarUsers} max={4} size="sm" />
          </div>

          <span className="text-xs text-orange-400 font-semibold hover:underline">
            Quản lý vai trò & lời mời →
          </span>
        </div>
      </div>

      {/* Tabs / Workspaces Grid Preview */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900">
          Không Gian Làm Việc Chuyến Đi
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to={`/trips/${tripId}`}
            className="rounded-2xl border-2 border-orange-500 bg-orange-50/40 p-5 space-y-2 text-left hover:bg-orange-50 transition-all hover:-translate-y-0.5 block shadow-xs"
          >
            <div className="flex items-center justify-between">
              <Compass className="h-6 w-6 text-[#FF6500]" />
              <Badge variant="orange">Khám phá ngay →</Badge>
            </div>
            <h4 className="font-bold text-slate-900">Lịch Trình 3 Cột</h4>
            <p className="text-xs text-slate-600">
              Timeline các hoạt động theo ngày, tìm kiếm địa điểm Omnibox và thẻ sự kiện.
            </p>
          </Link>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2 text-left hover:border-slate-300 transition-colors">
            <div className="flex items-center justify-between">
              <Vote className="h-6 w-6 text-[#FF6500]" />
              <Badge variant="orange">Giai đoạn 5</Badge>
            </div>
            <h4 className="font-bold text-slate-900">Biểu Quyết & Thảo Luận</h4>
            <p className="text-xs text-slate-600">
              Smart Dropzone kéo thả địa điểm, thẻ so sánh biểu quyết và chốt đồng thuận.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2 text-left hover:border-slate-300 transition-colors">
            <div className="flex items-center justify-between">
              <MapIcon className="h-6 w-6 text-slate-900" />
              <Badge variant="black">Giai đoạn 6</Badge>
            </div>
            <h4 className="font-bold text-slate-900">Bản Đồ Lộ Trình</h4>
            <p className="text-xs text-slate-600">
              Lộ trình di chuyển thông minh, marker đánh số tương ứng với timeline.
            </p>
          </div>

          <Link
            to={`/trips/${tripId}/expenses`}
            className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2 text-left hover:border-orange-400 hover:shadow-xs transition-all block"
          >
            <div className="flex items-center justify-between">
              <DollarSign className="h-6 w-6 text-[#FF6500]" />
              <Badge variant="orange">Khám phá →</Badge>
            </div>
            <h4 className="font-bold text-slate-900">Chi Tiêu & Quyết Toán</h4>
            <p className="text-xs text-slate-600">
              Chia tiền nhóm, theo dõi ai nợ ai và xác nhận thanh toán công nợ minh bạch.
            </p>
          </Link>
        </div>
      </div>

      <TripMembersModal
        tripId={tripId || ''}
        isOpen={isMembersModalOpen}
        onClose={() => setIsMembersModalOpen(false)}
      />
    </div>
  );
}

