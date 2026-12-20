import { useState } from 'react';
import { useMatch, useNavigate } from 'react-router-dom';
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
import { MAX_TRIP_MEMBERS, resolveTripPermissions } from '../utils/tripPermissions';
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
  Flag,
} from 'lucide-react';
import { ReportModal } from '@/features/moderation/components/ReportModal';
import { toast } from 'sonner';

interface TripMembersModalProps {
  tripId: string;
  isOpen: boolean;
  onClose: () => void;
  onTripLeft?: () => void;
  initialTab?: 'members' | 'invite';
}

export function TripMembersModal({
  tripId,
  isOpen,
  onClose,
  onTripLeft,
  initialTab = 'members',
}: TripMembersModalProps) {
  const { data: members = [], isLoading } = useTripMembers(tripId);
  const { mutate: updateRole, isPending: isUpdatingRole } = useUpdateMemberRole();
  const { mutate: removeMember, isPending: isRemoving } = useRemoveMember();
  const { mutate: leaveTrip, isPending: isLeaving } = useLeaveTrip();
  const { mutate: createInvitation, isPending: isInviting } = useCreateTripInvitation();
  const navigate = useNavigate();
  const selectedTripRoute = useMatch('/trips/:tripId');

  const currentUser = useAuthStore((state) => state.user);

  // Invitation Form States
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<TripRole>('MEMBER');
  const [linkRole, setLinkRole] = useState<'MEMBER' | 'VIEWER'>('MEMBER');
  const [generatedInviteUrl, setGeneratedInviteUrl] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'members' | 'invite'>(initialTab);
  const [confirmingRemove, setConfirmingRemove] = useState<{
    userId: string;
    name: string;
  } | null>(null);
  const [confirmingLeave, setConfirmingLeave] = useState(false);
  const [reportingMember, setReportingMember] = useState<{
    userId: string;
    label: string;
  } | null>(null);

  // Determine current user's role in this trip
  const currentMember = members.find((m) => m.userId === currentUser?.id);
  const permissions = resolveTripPermissions(members, currentUser?.id, isLoading);
  const isOrganizer = permissions.isOrganizer;
  const canInvite = permissions.canInvite;
  const isGroupFull = members.length >= MAX_TRIP_MEMBERS;
  const effectiveTab = canInvite ? activeTab : 'members';

  const handleCreateAndCopyLink = () => {
    if (!canInvite) return;
    if (generatedInviteUrl) {
      navigator.clipboard?.writeText(generatedInviteUrl);
      setIsCopied(true);
      toast.success('Đã sao chép liên kết mời!');
      setTimeout(() => setIsCopied(false), 2000);
      return;
    }
    if (isGroupFull) {
      toast.error(`Nhóm đã đạt giới hạn tối đa ${MAX_TRIP_MEMBERS} thành viên.`);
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
    if (!canInvite) return;
    if (isGroupFull) {
      toast.error(`Nhóm đã đạt giới hạn tối đa ${MAX_TRIP_MEMBERS} thành viên.`);
      return;
    }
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

  const closeMembersModal = () => {
    setConfirmingRemove(null);
    setConfirmingLeave(false);
    onClose();
  };

  const handleConfirmRemove = () => {
    if (!confirmingRemove || isRemoving) return;
    removeMember(
      { tripId, memberUserId: confirmingRemove.userId },
      { onSuccess: () => setConfirmingRemove(null) }
    );
  };

  const handleConfirmLeave = () => {
    if (isOrganizer || isLeaving) return;
    leaveTrip(
      { tripId },
      {
        onSuccess: () => {
          closeMembersModal();
          if (onTripLeft) {
            onTripLeft();
          } else if (selectedTripRoute?.params.tripId === tripId) {
            navigate('/home', { replace: true });
          }
        },
      }
    );
  };

  const getRoleBadge = (role: TripRole) => {
    switch (role) {
      case 'ORGANIZER':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-secondary-soft text-ink-primary border border-secondary">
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
      onClose={closeMembersModal}
      maxWidth="lg"
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-secondary-soft border border-primary-soft flex items-center justify-center text-ink-primary">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-lg font-bold text-ink-primary leading-snug">
              Thành Viên Chuyến Đi
            </span>
            <p className="text-xs text-slate-500 font-normal">
              Quản lý danh sách thành viên và phân quyền cộng tác ({members.length}/{MAX_TRIP_MEMBERS} người)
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
              effectiveTab === 'members'
                ? 'border-primary text-ink-primary'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="h-4 w-4" />
            Danh sách thành viên ({members.length}/{MAX_TRIP_MEMBERS})
          </button>
          {canInvite && (
            <button
              type="button"
              onClick={() => setActiveTab('invite')}
              className={`pb-2.5 px-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
                effectiveTab === 'invite'
                  ? 'border-primary text-ink-primary'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <UserPlus className="h-4 w-4" />
              Mời bạn bè
            </button>
          )}
        </div>

        {/* Tab 1: Member List */}
        {effectiveTab === 'members' && (
          <div className="space-y-4">
            {/* Quick Share Link Box (Organizer & Member only) */}
            {canInvite && (
              <div className="p-3 bg-surface/70 border border-secondary/60 rounded-2xl space-y-2.5">
                {isGroupFull && (
                  <p className="text-xs font-semibold text-warning bg-warning-bg border border-warning/30 rounded-xl px-3 py-2">
                    Nhóm đã đạt tối đa {MAX_TRIP_MEMBERS} thành viên. Không thể tạo liên kết mời mới.
                  </p>
                )}
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800">Liên kết tham gia nhanh</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {generatedInviteUrl || 'Tạo liên kết mời có hiệu lực 7 ngày cho nhóm bạn'}
                    </p>
                  </div>
                  <select
                    value={linkRole}
                    disabled={isGroupFull}
                    onChange={(e) => {
                      setLinkRole(e.target.value as 'MEMBER' | 'VIEWER');
                      setGeneratedInviteUrl(null);
                    }}
                    className="text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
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
                    disabled={isInviting || (isGroupFull && !generatedInviteUrl)}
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
                <Loader2 className="h-6 w-6 animate-spin text-ink-primary" />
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
                            className="w-10 h-10 rounded-full object-cover ring-2 ring-white shadow-sm shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-ink-primary text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm">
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
                        {isOrganizer && !isSelf && member.role !== 'ORGANIZER' ? (
                          <div className="flex items-center gap-1.5">
                            <select
                              value={member.role}
                              disabled={isUpdatingRole}
                              onChange={(e) =>
                                handleRoleChange(member.userId, e.target.value as TripRole)
                              }
                              className="text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary/20"
                            >
                              <option value="MEMBER">Thành viên</option>
                              <option value="VIEWER">Người xem</option>
                            </select>

                            <button
                              type="button"
                              onClick={() =>
                                setConfirmingRemove({
                                  userId: member.userId,
                                  name: displayName,
                                })
                              }
                              disabled={isRemoving}
                              title="Xóa thành viên"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          getRoleBadge(member.role)
                        )}
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() =>
                              setReportingMember({
                                userId: member.userId,
                                label: displayName,
                              })
                            }
                            title="Báo cáo người dùng"
                            aria-label={`Báo cáo ${displayName}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                          >
                            <Flag className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {confirmingRemove && (
              <div className="rounded-xl border border-red-200 bg-red-50/70 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-red-900">
                  Xóa <strong>{confirmingRemove.name}</strong> khỏi chuyến đi?
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={isRemoving}
                    onClick={() => setConfirmingRemove(null)}
                  >
                    Hủy
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    isLoading={isRemoving}
                    onClick={handleConfirmRemove}
                  >
                    Xác nhận xóa
                  </Button>
                </div>
              </div>
            )}

            {/* Bottom Actions: Leave Trip */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <Shield className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {isOrganizer
                    ? 'Trưởng nhóm không thể tự rời chuyến đi.'
                    : 'Trưởng nhóm có quyền phân vai trò và quản lý thành viên.'}
                </span>
              </div>

              {currentMember && !isOrganizer && !confirmingLeave && (
                <button
                  type="button"
                  onClick={() => setConfirmingLeave(true)}
                  disabled={isLeaving}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Rời chuyến đi</span>
                </button>
              )}
            </div>

            {currentMember && !isOrganizer && confirmingLeave && (
              <div className="rounded-xl border border-red-200 bg-red-50/70 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-red-900">
                  Bạn chắc chắn muốn rời khỏi chuyến đi này?
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={isLeaving}
                    onClick={() => setConfirmingLeave(false)}
                  >
                    Hủy
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    isLoading={isLeaving}
                    onClick={handleConfirmLeave}
                  >
                    Rời chuyến đi
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Invite by Email */}
        {effectiveTab === 'invite' && canInvite && (
          <form onSubmit={handleSendInvite} className="space-y-4">
            {isGroupFull && (
              <p className="text-xs font-semibold text-warning bg-warning-bg border border-warning/30 rounded-xl px-3 py-2">
                Nhóm đã đạt tối đa {MAX_TRIP_MEMBERS} thành viên. Không thể gửi thêm lời mời qua email.
              </p>
            )}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Mail className="h-4 w-4 text-ink-primary" />
                Địa chỉ email người nhận
              </label>
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="vd: bạn_be@gmail.com"
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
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
                      ? 'border-primary bg-secondary-soft/40 text-slate-900 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs flex items-center gap-1.5">
                      <UserCheck className="h-4 w-4 text-ink-primary" />
                      Thành viên
                    </span>
                    <input
                      type="radio"
                      name="role"
                      value="MEMBER"
                      checked={inviteRole === 'MEMBER'}
                      onChange={() => setInviteRole('MEMBER')}
                      className="accent-primary"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Được quyền tạo hoạt động, bình chọn và thảo luận lịch trình.
                  </p>
                </label>

                <label
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                    inviteRole === 'VIEWER'
                      ? 'border-primary bg-secondary-soft/40 text-slate-900 shadow-sm'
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
                      className="accent-primary"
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
                disabled={isInviting || isGroupFull || !inviteEmail.trim()}
                leftIcon={isInviting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                className="rounded-xl px-4 py-2"
              >
                {isInviting ? 'Đang gửi...' : 'Gửi lời mời'}
              </Button>
            </div>
          </form>
        )}
      </div>
      <ReportModal
        isOpen={Boolean(reportingMember)}
        onClose={() => setReportingMember(null)}
        targetType="USER"
        targetId={reportingMember?.userId ?? ''}
        targetLabel={reportingMember?.label}
      />
    </Modal>
  );
}
