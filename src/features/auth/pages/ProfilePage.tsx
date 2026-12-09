import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  User,
  Shield,
  Laptop,
  ArrowLeft,
  Save,
  KeyRound,
  LogOut,
  Trash2,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { authApi, getAuthError } from '../api/authApi';
import { useAuthStore } from '../stores/authStore';
import {
  changePasswordSchema,
  profileSchema,
  type ChangePasswordValues,
  type ProfileValues,
} from '../schemas/auth.schemas';
import { PasswordStrength } from '../components/PasswordStrength';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, setUser, clearAuth } = useAuthStore();
  const [isLogoutAllModalOpen, setIsLogoutAllModalOpen] = useState(false);
  const [pendingPasswordValues, setPendingPasswordValues] = useState<Pick<
    ChangePasswordValues,
    'currentPassword' | 'newPassword'
  > | null>(null);

  const { data: profile, isLoading: isProfileLoading } = useQuery({
    queryKey: ['user-profile'],
    queryFn: () => authApi.getProfile(),
  });

  const { data: sessions = [], isLoading: isSessionsLoading } = useQuery({
    queryKey: ['auth-sessions'],
    queryFn: () => authApi.getSessions(0),
  });

  const resolvedDisplayName = profile?.displayName ?? user?.displayName ?? '';

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    mode: 'onTouched',
    values: { displayName: resolvedDisplayName },
  });

  const passwordForm = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    mode: 'onTouched',
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const newPasswordValue = useWatch({
    control: passwordForm.control,
    name: 'newPassword',
    defaultValue: '',
  });

  const updateProfileMutation = useMutation({
    mutationFn: (name: string) => authApi.updateProfile(name),
    onSuccess: (updated) => {
      queryClient.setQueryData(['user-profile'], updated);
      if (user) {
        setUser({
          ...user,
          displayName: updated.displayName,
        });
      }
      profileForm.reset({ displayName: updated.displayName });
      toast.success('Đã cập nhật tên hiển thị!');
    },
    onError: (err) => {
      toast.error(getAuthError(err));
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: ({ currentPassword, newPassword }: Pick<ChangePasswordValues, 'currentPassword' | 'newPassword'>) =>
      authApi.changePassword(currentPassword, newPassword),
    onSuccess: () => {
      setPendingPasswordValues(null);
      toast.success('Đã đổi mật khẩu và đăng xuất tất cả thiết bị. Vui lòng đăng nhập lại.');
      clearAuth();
      queryClient.clear();
      navigate('/login', { replace: true });
    },
    onError: (err) => {
      setPendingPasswordValues(null);
      toast.error(getAuthError(err));
    },
  });

  const revokeSessionMutation = useMutation({
    mutationFn: (sessionId: string) => authApi.revokeSession(sessionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth-sessions'] });
      toast.success('Đã đăng xuất thiết bị được chọn.');
    },
    onError: (err) => {
      toast.error(getAuthError(err));
    },
  });

  const logoutAllMutation = useMutation({
    mutationFn: () => authApi.logoutAll(),
    onSuccess: () => {
      setIsLogoutAllModalOpen(false);
      toast.success('Đã đăng xuất tất cả thiết bị.');
      clearAuth();
      queryClient.clear();
      navigate('/login', { replace: true });
    },
    onError: (err) => {
      toast.error(getAuthError(err));
    },
  });

  const effectiveProvider = profile?.authProvider || user?.authProvider || 'LOCAL';
  const effectiveEmail = profile?.email || user?.email || '';
  const revokingSessionId = revokeSessionMutation.isPending ? revokeSessionMutation.variables : null;

  return (
    <div className="max-w-4xl mx-auto pb-16 space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            to="/home"
            className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-ink-primary-secondary hover:text-ink-primary transition-colors rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Quay lại Bảng điều khiển</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black text-ink-primary tracking-tight">
            Hồ Sơ &amp; Bảo Mật Tài Khoản
          </h1>
          <p className="text-xs sm:text-sm text-ink-primary-secondary">
            Quản lý thông tin cá nhân, mật khẩu và các thiết bị đang đăng nhập vào ViGo.
          </p>
        </div>
      </div>

      {/* Card 1: Personal Info */}
      <section className="bg-card rounded-3xl border border-border-subtle shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <Avatar
              src={user?.avatarUrl}
              name={profile?.displayName || user?.displayName || 'U'}
              size="lg"
            />
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold text-ink-primary">
                  {profile?.displayName || user?.displayName || 'Người dùng ViGo'}
                </h2>
                <Badge variant={effectiveProvider === 'GOOGLE' ? 'orange' : 'neutral'}>
                  {effectiveProvider === 'GOOGLE' ? 'Google Account' : 'Email & Mật khẩu'}
                </Badge>
              </div>
              <p className="text-xs text-ink-primary-secondary flex items-center gap-1.5">
                <span>{effectiveEmail}</span>
                {profile?.emailVerifiedAt && (
                  <span className="inline-flex items-center gap-0.5 text-success font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Đã xác minh
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>

        <form
          noValidate
          onSubmit={profileForm.handleSubmit(({ displayName }) => updateProfileMutation.mutate(displayName))}
          className="space-y-4 pt-4 border-t border-border-subtle"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-ink-primary">
            <User className="h-4 w-4 text-ink-primary" aria-hidden="true" />
            <span>Thông tin cơ bản</span>
          </div>

          {isProfileLoading ? (
            <div className="flex items-center gap-2 text-xs text-ink-primary-secondary py-2">
              <Loader2 className="h-4 w-4 animate-spin text-ink-primary" aria-hidden="true" />
              <span>Đang tải hồ sơ...</span>
            </div>
          ) : (
            <fieldset disabled={updateProfileMutation.isPending} className="min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Tên hiển thị"
                placeholder="Nhập tên hiển thị của bạn"
                maxLength={80}
                error={profileForm.formState.errors.displayName?.message}
                {...profileForm.register('displayName')}
              />
              <Input
                label="Địa chỉ email"
                value={effectiveEmail}
                disabled
                helperText="Email dùng để định danh tài khoản và nhận lời mời chuyến đi."
              />
            </fieldset>
          )}

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!profileForm.formState.isDirty || isProfileLoading}
              isLoading={updateProfileMutation.isPending}
              leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
            >
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </section>

      {/* Card 2: Password & Security */}
      <section className="bg-card rounded-3xl border border-border-subtle shadow-sm p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold text-ink-primary">
          <Shield className="h-4 w-4 text-ink-primary" aria-hidden="true" />
          <span>Đổi mật khẩu</span>
        </div>

        {effectiveProvider === 'GOOGLE' ? (
          <div className="p-4 rounded-2xl bg-page border border-border-subtle text-xs text-ink-primary-secondary leading-relaxed">
            Tài khoản của bạn đăng nhập bằng <strong className="text-ink-primary">Google</strong> nên không sử dụng mật khẩu riêng của ViGo. Bạn có thể quản lý bảo mật mật khẩu trực tiếp trong Tài khoản Google.
          </div>
        ) : (
          <form
            noValidate
            onSubmit={passwordForm.handleSubmit((values) =>
              setPendingPasswordValues({
                currentPassword: values.currentPassword,
                newPassword: values.newPassword,
              })
            )}
            className="space-y-4"
          >
            <fieldset disabled={changePasswordMutation.isPending} className="min-w-0 max-w-md space-y-4">
              <Input
                label="Mật khẩu hiện tại"
                isPassword
                autoComplete="current-password"
                placeholder="Nhập mật khẩu cũ"
                error={passwordForm.formState.errors.currentPassword?.message}
                {...passwordForm.register('currentPassword')}
              />
              <Input
                label="Mật khẩu mới"
                isPassword
                autoComplete="new-password"
                placeholder="Tối thiểu 8 ký tự"
                error={passwordForm.formState.errors.newPassword?.message}
                {...passwordForm.register('newPassword')}
              />
              {newPasswordValue.length > 0 && (
                <div className="rounded-2xl border border-border-subtle bg-page/60 p-4">
                  <PasswordStrength password={newPasswordValue} />
                </div>
              )}
              <Input
                label="Xác nhận mật khẩu mới"
                isPassword
                autoComplete="new-password"
                placeholder="Nhập lại mật khẩu mới"
                error={passwordForm.formState.errors.confirmPassword?.message}
                {...passwordForm.register('confirmPassword')}
              />
            </fieldset>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <p className="text-xs text-ink-primary-secondary">
                Đổi mật khẩu sẽ tự động đăng xuất tất cả thiết bị (bao gồm cả thiết bị này) để bảo vệ tài khoản.
              </p>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={changePasswordMutation.isPending}
                leftIcon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
              >
                Đổi mật khẩu
              </Button>
            </div>
          </form>
        )}
      </section>

      {/* Card 3: Active Sessions */}
      <section className="bg-card rounded-3xl border border-border-subtle shadow-sm p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-sm font-bold text-ink-primary">
              <Laptop className="h-4 w-4 text-ink-primary" aria-hidden="true" />
              <span>Phiên đăng nhập đang hoạt động ({sessions.length})</span>
            </div>
            <p className="text-xs text-ink-primary-secondary">
              Kiểm tra các thiết bị đã đăng nhập và thu hồi nếu thấy truy cập lạ.
            </p>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            isLoading={logoutAllMutation.isPending}
            onClick={() => setIsLogoutAllModalOpen(true)}
            leftIcon={<LogOut className="h-4 w-4 text-error" aria-hidden="true" />}
          >
            Đăng xuất tất cả
          </Button>
        </div>

        {isSessionsLoading ? (
          <div className="flex items-center gap-2 text-xs text-ink-primary-secondary py-4">
            <Loader2 className="h-4 w-4 animate-spin text-ink-primary" aria-hidden="true" />
            <span>Đang tải danh sách phiên đăng nhập...</span>
          </div>
        ) : sessions.length === 0 ? (
          <p className="text-xs text-ink-primary-secondary py-2">Không có phiên đăng nhập nào.</p>
        ) : (
          <div className="divide-y divide-border-subtle">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="py-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      title={s.deviceName || 'Trình duyệt Web'}
                      className="text-xs sm:text-sm font-bold text-ink-primary truncate max-w-md"
                    >
                      {s.deviceName || 'Trình duyệt Web'}
                    </span>
                    {s.current && (
                      <Badge variant="orange" size="sm">
                        Thiết bị hiện tại
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-ink-primary-secondary">
                    Đăng nhập: {formatDateTime(s.createdAt)} • Dùng gần nhất: {formatDateTime(s.lastUsedAt || s.createdAt)}
                  </p>
                </div>

                {!s.current && (
                  <button
                    type="button"
                    disabled={revokingSessionId === s.id}
                    onClick={() => revokeSessionMutation.mutate(s.id)}
                    className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-error hover:bg-error-bg px-3 py-1.5 rounded-xl transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
                    title="Đăng xuất thiết bị này"
                  >
                    {revokingSessionId === s.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{revokingSessionId === s.id ? 'Đang thu hồi…' : 'Thu hồi'}</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <Modal
        isOpen={pendingPasswordValues !== null}
        onClose={() => {
          if (!changePasswordMutation.isPending) setPendingPasswordValues(null);
        }}
        maxWidth="sm"
        title="Xác nhận đổi mật khẩu?"
        description="Sau khi đổi mật khẩu, tất cả phiên đăng nhập hiện tại (bao gồm cả thiết bị này) sẽ tự động đăng xuất và bạn sẽ cần đăng nhập lại."
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={changePasswordMutation.isPending}
            onClick={() => setPendingPasswordValues(null)}
          >
            Hủy
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={changePasswordMutation.isPending}
            onClick={() => {
              if (pendingPasswordValues) changePasswordMutation.mutate(pendingPasswordValues);
            }}
          >
            Xác nhận đổi mật khẩu
          </Button>
        </div>
      </Modal>

      <Modal
        isOpen={isLogoutAllModalOpen}
        onClose={() => {
          if (!logoutAllMutation.isPending) setIsLogoutAllModalOpen(false);
        }}
        maxWidth="sm"
        title="Đăng xuất tất cả thiết bị?"
        description="Tất cả phiên đăng nhập đang hoạt động (bao gồm cả thiết bị này) sẽ bị kết thúc. Bạn sẽ cần đăng nhập lại."
      >
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={logoutAllMutation.isPending}
            onClick={() => setIsLogoutAllModalOpen(false)}
          >
            Hủy
          </Button>
          <Button
            type="button"
            variant="danger"
            size="sm"
            isLoading={logoutAllMutation.isPending}
            onClick={() => logoutAllMutation.mutate()}
          >
            Đăng xuất tất cả
          </Button>
        </div>
      </Modal>
    </div>
  );
}
