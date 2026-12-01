import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  useTripMembers,
  useUpdateMemberRole,
  useRemoveMember,
  useLeaveTrip,
  useCreateTripInvitation,
} from '../hooks/useTrips';
import { useAuthStore } from '@/features/auth/stores/authStore';
import type { TripRole } from '../types/trip.types';
import {
  Users,
  Crown,
  UserCheck,
  Eye,
  Trash2,
  LogOut,
  Copy,
  Check,
  Mail,
  Send,
  Loader2,
  Shield,
  UserPlus,
} from 'lucide-react';
import { toast } from 'sonner';

interface TripMembersModalProps {
  tripId: string;
  isOpen: boolean;
  onClose: () => void;
  onTripLeft?: () => void;
}

export function TripMembersModal({
  tripId,
  isOpen,
  onClose,
  onTripLeft,
}: TripMembersModalProps) {
  const { data: members = [], isLoading } = useTripMembers(tripId);
  const { mutate: updateRole, isPending: isUpdatingRole } = useUpdateMemberRole();
  const { mutate: removeMember, isPending: isRemoving } = useRemoveMember();
  const { mutate: leaveTrip, isPending: isLeaving } = useLeaveTrip();
  const { mutate: createInvitation, isPending: isInviting } = useCreateTripInvitation();

  const currentUser = useAuthStore((state) => state.user);

  // Invitation Form States
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<TripRole>('MEMBER');
  const [linkRole, setLinkRole] = useState<'MEMBER' | 'VIEWER'>('MEMBER');
  const [generatedInviteUrl, setGeneratedInviteUrl] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'members' | 'invite'>('members');

  // Determine current user's role in this trip
  const currentMember = members.find((m) => m.userId === currentUser?.id);
  const isOrganizer = currentMember?.role === 'ORGANIZER';
  const canInvite = currentMember?.role === 'ORGANIZER' || currentMember?.role === 'MEMBER';

  const handleCreateAndCopyLink = () => {
    if (generatedInviteUrl) {
      navigator.clipboard?.writeText(generatedInviteUrl);
      setIsCopied(true);
      toast.success('Đã sao chép liên kết mời!');
      setTimeout(() => setIsCopied(false), 2000);
      return;
    }

    createInvitation(
      {
        tripId,
        data: {
          type: 'LINK',
          role: linkRole,
        },
      },
      {
        onSuccess: (res) => {
          if (res.invitationUrl) {
            setGeneratedInviteUrl(res.invitationUrl);
            navigator.clipboard?.writeText(res.invitationUrl);
            setIsCopied(true);
            toast.success('Đã tạo và sao chép liên kết mời!');
            setTimeout(() => setIsCopied(false), 2000);
          }
        },
      }
    );
  };

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) {
      toast.error('Vui lòng nhập địa chỉ email hợp lệ');
      return;
    }

    createInvitation(
      {
        tripId,
        data: {
          type: 'EMAIL',
          email: inviteEmail.trim(),
          role: inviteRole,
        },
      },
      {
        onSuccess: () => {
          setInviteEmail('');
          setActiveTab('members');
        },
      }
    );
  };

  const handleRoleChange = (memberUserId: string, newRole: TripRole) => {
    updateRole({
      tripId,
      memberUserId,
      role: newRole,
    });
  };

  const handleRemove = (memberUserId: string, memberName: string) => {
    if (confirm(`Bạn có chắc chắn muốn xóa "${memberName}" khỏi chuyến đi này không?`)) {
      removeMember({ tripId, memberUserId });
    }
  };

  const handleLeave = () => {
    const otherOrganizers = members.filter(
      (m) => m.role === 'ORGANIZER' && m.userId !== currentUser?.id
    );

    if (isOrganizer && otherOrganizers.length === 0 && members.length > 1) {
      toast.error('Bạn là Trưởng nhóm duy nhất!', {
        description: 'Vui lòng chỉ định một thành viên khác làm Trưởng nhóm trước khi rời chuyến đi.',
      });
      return;
    }

    if (confirm('Bạn có chắc chắn muốn rời khỏi chuyến đi này không?')) {
      leaveTrip(tripId, {
        onSuccess: () => {
          onClose();
          onTripLeft?.();
        },
      });
    }
  };

  const getRoleBadge = (role: TripRole) => {
    switch (role) {
      case 'ORGANIZER':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-50 text-[#FF6500] border border-orange-200">
            <Crown className="h-3 w-3" />
            Trưởng nhóm
          </span>
        );
      case 'MEMBER':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <UserCheck className="h-3 w-3" />
            Thành viên
          </span>
        );
      case 'VIEWER':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
            <Eye className="h-3 w-3" />
            Người xem
          </span>
        );
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="lg"
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#FF6500]">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 leading-snug">
              Thành Viên Chuyến Đi
            </h3>
            <p className="text-xs text-slate-500 font-normal">
              Quản lý danh sách thành viên và phân quyền cộng tác ({members.length} người)
            </p>
          </div>
        </div>
      }
    >
      <div className="space-y-5 pt-1">
        {/* Navigation Tabs */}
        <div className="flex items-center border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className={`pb-2.5 px-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'members'
                ? 'border-[#FF6500] text-[#FF6500]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="h-4 w-4" />
            Danh sách thành viên ({members.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('invite')}
            className={`pb-2.5 px-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'invite'
                ? 'border-[#FF6500] text-[#FF6500]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <UserPlus className="h-4 w-4" />
            Mời bạn bè
          </button>
        </div>

        {/* Tab 1: Member List */}
        {activeTab === 'members' && (
          <div className="space-y-4">
            {/* Quick Share Link Box (Organizer & Member only) */}
            {canInvite && (
              <div className="p-3 bg-orange-50/50 border border-orange-200/60 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800">Liên kết tham gia nhanh</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {generatedInviteUrl || 'Tạo liên kết mời có hiệu lực 7 ngày cho nhóm bạn'}
                    </p>
                  </div>
                  <select
                    value={linkRole}
                    onChange={(e) => {
                      setLinkRole(e.target.value as 'MEMBER' | 'VIEWER');
                      setGeneratedInviteUrl(null);
                    }}
                    className="text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  >
                    <option value="MEMBER">Thành viên</option>
                    <option value="VIEWER">Người xem</option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-2">
                  {generatedInviteUrl && (
                    <button
                      type="button"
                      onClick={() => setGeneratedInviteUrl(null)}
                      className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 px-2 py-1"
                    >
                      Tạo link mới
                    </button>
                  )}
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={handleCreateAndCopyLink}
                    disabled={isInviting}
                    leftIcon={
                      isInviting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isCopied ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )
                    }
                    className="shrink-0 rounded-xl text-xs py-1.5 px-3"
                  >
                    {isCopied
                      ? 'Đã sao chép'
                      : generatedInviteUrl
                        ? 'Sao chép link'
                        : 'Tạo & sao chép link'}
                  </Button>
                </div>
              </div>
            )}

            {/* Members List Container */}
            {isLoading ? (
              <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
                <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
                <p className="text-xs">Đang tải danh sách thành viên...</p>
              </div>
            ) : members.length === 0 ? (
              <div className="py-8 text-center text-slate-500 text-xs">
                Chưa có thành viên nào tham gia.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto pr-1">
                {members.map((member) => {
                  const isSelf = member.userId === currentUser?.id;
                  const displayName = member.displayName || member.email?.split('@')[0] || 'Thành viên ViGo';
                  const initial = displayName.charAt(0).toUpperCase();

                  return (
                    <div
                      key={member.id}
                      className="py-3 flex items-center justify-between gap-3 group"
                    >
                      {/* Avatar & User Info */}
                      <div className="flex items-center gap-3 min-w-0">
                        {member.avatarUrl ? (
                          <img
                            src={member.avatarUrl}
                            alt={displayName}
                            className="w-10 h-10 rounded-full object-cover ring-2 ring-white shadow-xs shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-slate-800 text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-xs">
                            {initial}
                          </div>
                        )}

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-bold text-slate-900 truncate">
                              {displayName}
                            </span>
                            {isSelf && (
                              <Badge variant="orange" size="sm">
                                Bạn
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 truncate">
                            {member.email || 'Thành viên nhóm'}
                          </p>
                        </div>
                      </div>

                      {/* Role Badge or Role Selector */}
                      <div className="flex items-center gap-2 shrink-0">
                        {isOrganizer && !isSelf ? (
                          <div className="flex items-center gap-1.5">
                            <select
                              value={member.role}
                              disabled={isUpdatingRole}
                              onChange={(e) =>
                                handleRoleChange(member.userId, e.target.value as TripRole)
                              }
                              className="text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                            >
                              <option value="ORGANIZER">Trưởng nhóm</option>
                              <option value="MEMBER">Thành viên</option>
                              <option value="VIEWER">Người xem</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => handleRemove(member.userId, displayName)}
                              disabled={isRemoving}
                              title="Xóa thành viên"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          getRoleBadge(member.role)
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Bottom Actions: Leave Trip */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <Shield className="h-3.5 w-3.5" />
                <span>Trưởng nhóm có quyền phân vai trò và quản lý thành viên.</span>
              </div>

              {currentMember && (
                <button
                  type="button"
                  onClick={handleLeave}
                  disabled={isLeaving}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-xl transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Rời chuyến đi</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Invite by Email */}
        {activeTab === 'invite' && (
          <form onSubmit={handleSendInvite} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Mail className="h-4 w-4 text-[#FF6500]" />
                Địa chỉ email người nhận
              </label>
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="vd: bạn_be@gmail.com"
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
              />
              <p className="text-[11px] text-slate-500">
                Hệ thống sẽ gửi thư mời kèm đường dẫn tham gia trực tiếp vào chuyến đi.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800">
                Vai trò khi tham gia
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                    inviteRole === 'MEMBER'
                      ? 'border-orange-500 bg-orange-50/40 text-slate-900 shadow-xs'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs flex items-center gap-1.5">
                      <UserCheck className="h-4 w-4 text-[#FF6500]" />
                      Thành viên
                    </span>
                    <input
                      type="radio"
                      name="role"
                      value="MEMBER"
                      checked={inviteRole === 'MEMBER'}
                      onChange={() => setInviteRole('MEMBER')}
                      className="accent-orange-600"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Được quyền tạo hoạt động, bình chọn và thảo luận lịch trình.
                  </p>
                </label>

                <label
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                    inviteRole === 'VIEWER'
                      ? 'border-orange-500 bg-orange-50/40 text-slate-900 shadow-xs'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs flex items-center gap-1.5">
                      <Eye className="h-4 w-4 text-slate-500" />
                      Người xem
                    </span>
                    <input
                      type="radio"
                      name="role"
                      value="VIEWER"
                      checked={inviteRole === 'VIEWER'}
                      onChange={() => setInviteRole('VIEWER')}
                      className="accent-orange-600"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Chỉ có quyền xem lịch trình, không được thêm hoặc xóa hoạt động.
                  </p>
                </label>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setActiveTab('members')}
              >
                Quay lại
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={isInviting || !inviteEmail.trim()}
                leftIcon={isInviting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                className="rounded-xl px-4 py-2"
              >
                {isInviting ? 'Đang gửi...' : 'Gửi lời mời'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
