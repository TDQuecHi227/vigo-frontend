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
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  Eye,
  Flag,
  Link2,
  Loader2,
  LogOut,
  Mail,
  Send,
  Shield,
  UserCheck,
  UserCog,
  X,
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
}: TripMembersModalProps) {
  const { data: members = [], isLoading } = useTripMembers(tripId);
  const { mutate: updateRole, isPending: isUpdatingRole } = useUpdateMemberRole();
  const { mutate: removeMember, isPending: isRemoving } = useRemoveMember();
  const { mutate: leaveTrip, isPending: isLeaving } = useLeaveTrip();
  const { mutate: createInvitation, isPending: isInviting } = useCreateTripInvitation();
  const navigate = useNavigate();
  const selectedTripRoute = useMatch('/trips/:tripId');

  const currentUser = useAuthStore((state) => state.user);

  // Shared permission toggle ("Có thể chỉnh sửa" | "Chỉ xem")
  const [selectedRole, setSelectedRole] = useState<'MEMBER' | 'VIEWER'>('MEMBER');
  const [inviteEmail, setInviteEmail] = useState('');
  const [generatedInviteUrl, setGeneratedInviteUrl] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [isManageOpen, setIsManageOpen] = useState(false);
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
  const displayedMembers = isOrganizer
    ? members.filter((m) => m.userId !== currentUser?.id)
    : members;
  const showMembersList = !canInvite || (isOrganizer && isManageOpen);

  const handleSelectPermission = (role: 'MEMBER' | 'VIEWER') => {
    if (role === selectedRole) return;
    setSelectedRole(role);
    setGeneratedInviteUrl(null);
    setIsCopied(false);
  };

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
          role: selectedRole,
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
          role: selectedRole,
        },
      },
      {
        onSuccess: () => {
          setInviteEmail('');
          setIsManageOpen(true);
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
      maxWidth="md"
      title={
        <div className="text-center pl-8">
          <span className="text-lg font-bold text-ink-primary">
            {canInvite ? 'Mời bạn đồng hành' : 'Thành viên chuyến đi'}
          </span>
        </div>
      }
    >
      <div className="space-y-3.5 pt-1">
        {canInvite && (
          <>
            {/* Segmented Permission Toggle */}
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface p-1 border border-border-subtle">
              <button
                type="button"
                onClick={() => handleSelectPermission('MEMBER')}
                className={`rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer ${
                  selectedRole === 'MEMBER'
                    ? 'bg-card text-ink-primary shadow-xs font-bold'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                Có thể chỉnh sửa
              </button>
              <button
                type="button"
                onClick={() => handleSelectPermission('VIEWER')}
                className={`rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer ${
                  selectedRole === 'VIEWER'
                    ? 'bg-card text-ink-primary shadow-xs font-bold'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                Chỉ xem
              </button>
            </div>

            {isGroupFull && (
              <p className="text-xs font-semibold text-warning bg-warning-bg border border-warning/30 rounded-xl px-3 py-2">
                Nhóm đã đạt tối đa {MAX_TRIP_MEMBERS} thành viên. Không thể gửi thêm lời mời mới.
              </p>
            )}

            {/* Row 1: One-click Link Invite */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border-default bg-card pl-3.5 pr-1.5 py-1.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <Link2 className="h-4 w-4 shrink-0 text-ink-secondary" aria-hidden="true" />
                <span className="truncate text-xs sm:text-sm text-ink-primary">
                  {generatedInviteUrl
                    ? generatedInviteUrl
                    : selectedRole === 'MEMBER'
                      ? 'Liên kết mời chỉnh sửa (7 ngày)'
                      : 'Liên kết mời chỉ xem (7 ngày)'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCreateAndCopyLink}
                disabled={isInviting || (isGroupFull && !generatedInviteUrl)}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-primary hover:bg-primary-hover active:bg-primary-active disabled:opacity-50 px-4 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
              >
                {isInviting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : isCopied ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : null}
                <span>{isCopied ? 'Đã sao chép' : 'Sao chép liên kết'}</span>
              </button>
            </div>

            {/* Row 2: Inline Email Invite */}
            <form
              onSubmit={handleSendInvite}
              className="flex items-center gap-2 rounded-xl bg-surface px-3.5 py-2 border border-transparent focus-within:border-border-default focus-within:bg-card transition-colors"
            >
              <Mail className="h-4 w-4 shrink-0 text-ink-secondary" aria-hidden="true" />
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                disabled={isGroupFull}
                placeholder="Mời qua email"
                aria-label="Mời qua email"
                className="min-w-0 flex-1 bg-transparent text-sm text-ink-primary placeholder:text-ink-secondary focus:outline-none disabled:opacity-50"
              />
              {inviteEmail.trim() && (
                <button
                  type="submit"
                  disabled={isInviting || isGroupFull}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-ink-primary hover:bg-slate-800 disabled:opacity-50 px-3 text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  {isInviting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>Gửi</span>
                </button>
              )}
            </form>

            {/* Row 3: Manage Companions Toggle (Organizer only) */}
            {isOrganizer && (
              <div className="border-t border-border-subtle pt-2.5">
                <button
                  type="button"
                  onClick={() => setIsManageOpen((prev) => !prev)}
                  aria-expanded={isManageOpen}
                  className="flex w-full items-center justify-between rounded-xl px-1.5 py-2 text-xs font-bold text-ink-secondary hover:text-ink-primary transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <UserCog className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Quản lý bạn đồng hành ({displayedMembers.length})
                    </span>
                  </span>
                  {isManageOpen ? (
                    <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                </button>
              </div>
            )}
          </>
        )}

        {/* Members List Container */}
        {showMembersList && (
          <div className="space-y-3">
            {isLoading ? (
              <div className="py-8 flex flex-col items-center justify-center text-slate-400 gap-2">
                <Loader2 className="h-5 w-5 animate-spin text-ink-primary" />
                <p className="text-xs">Đang tải danh sách thành viên...</p>
              </div>
            ) : displayedMembers.length === 0 ? (
              <div className="py-6 text-center text-slate-500 text-xs">
                {isOrganizer
                  ? 'Chưa có bạn đồng hành nào khác.'
                  : 'Chưa có thành viên nào tham gia.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto pr-1">
                {displayedMembers.map((member) => {
                  const isSelf = member.userId === currentUser?.id;
                  const displayName =
                    member.displayName || member.email?.split('@')[0] || 'Thành viên ViGo';
                  const initial = displayName.charAt(0).toUpperCase();

                  return (
                    <div
                      key={member.id}
                      className="py-2.5 flex items-center justify-between gap-3 group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {member.avatarUrl ? (
                          <img
                            src={member.avatarUrl}
                            alt={displayName}
                            className="w-9 h-9 rounded-full object-cover ring-2 ring-white shadow-sm shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-ink-primary text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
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

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isOrganizer && !isSelf && member.role !== 'ORGANIZER' ? (
                          <div className="flex items-center gap-1">
                            <select
                              value={member.role}
                              disabled={isUpdatingRole}
                              onChange={(e) =>
                                handleRoleChange(member.userId, e.target.value as TripRole)
                              }
                              className="text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 focus:outline-none"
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
                              aria-label={`Xóa ${displayName}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                            >
                              <X className="h-4 w-4" />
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
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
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

            <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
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
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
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
