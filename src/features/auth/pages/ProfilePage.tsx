import { useState } from 'react';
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
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';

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

  const { data: profile, isLoading: isProfileLoading } = useQuery({
    queryKey: ['user-profile'],
    queryFn: () => authApi.getProfile(),
  });

  const { data: sessions = [], isLoading: isSessionsLoading } = useQuery({
    queryKey: ['auth-sessions'],
    queryFn: () => authApi.getSessions(0),
  });

  const [displayNameDraft, setDisplayNameDraft] = useState<string | null>(null);
  const currentDisplayName = displayNameDraft ?? profile?.displayName ?? user?.displayName ?? '';

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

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
      setDisplayNameDraft(null);
      toast.success('Đã cập nhật tên hiển thị!');
    },
    onError: (err) => {
      toast.error(getAuthError(err));
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: () => authApi.changePassword(currentPassword, newPassword),
    onSuccess: () => {
      toast.success('Đã đổi mật khẩu và đăng xuất tất cả thiết bị. Vui lòng đăng nhập lại.');
      clearAuth();
      queryClient.clear();
      navigate('/login', { replace: true });
    },
    onError: (err) => {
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
      toast.success('Đã đăng xuất tất cả thiết bị.');
      clearAuth();
      queryClient.clear();
      navigate('/login', { replace: true });
    },
    onError: (err) => {
      toast.error(getAuthError(err));
    },
  });

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = currentDisplayName.trim();
    if (trimmed.length < 2 || trimmed.length > 80) {
      toast.error('Tên hiển thị phải từ 2 đến 80 ký tự.');
      return;
    }
    updateProfileMutation.mutate(trimmed);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error('Vui lòng nhập mật khẩu hiện tại.');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('Mật khẩu mới phải có ít nhất 8 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp.');
      return;
    }
    changePasswordMutation.mutate();
  };

  const effectiveProvider = profile?.authProvider || user?.authProvider || 'LOCAL';
  const effectiveEmail = profile?.email || user?.email || '';

  return (
    <div className="max-w-4xl mx-auto pb-16 space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            to="/home"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#FF6500] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay lại Bảng điều khiển</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Hồ Sơ &amp; Bảo Mật Tài Khoản
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Quản lý thông tin cá nhân, mật khẩu và các thiết bị đang đăng nhập vào ViGo.
          </p>
        </div>
      </div>

      {/* Card 1: Personal Info */}
      <section className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <Avatar
              src={user?.avatarUrl}
              name={profile?.displayName || user?.displayName || 'U'}
              size="lg"
            />
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold text-slate-900">
                  {profile?.displayName || user?.displayName || 'Người dùng ViGo'}
                </h2>
                <Badge variant={effectiveProvider === 'GOOGLE' ? 'orange' : 'neutral'}>
                  {effectiveProvider === 'GOOGLE' ? 'Google Account' : 'Email & Mật khẩu'}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <span>{effectiveEmail}</span>
                {profile?.emailVerifiedAt && (
                  <span className="inline-flex items-center gap-0.5 text-emerald-600 font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Đã xác minh
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <User className="h-4 w-4 text-[#FF6500]" />
            <span>Thông tin cơ bản</span>
          </div>

          {isProfileLoading ? (
            <div className="flex items-center gap-2 text-xs text-slate-500 py-2">
              <Loader2 className="h-4 w-4 animate-spin text-[#FF6500]" />
              <span>Đang tải hồ sơ...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Tên hiển thị"
                value={currentDisplayName}
                onChange={(e) => setDisplayNameDraft(e.target.value)}
                placeholder="Nhập tên hiển thị của bạn"
                maxLength={80}
                required
              />
              <Input
                label="Địa chỉ email"
                value={effectiveEmail}
                disabled
                helperText="Email dùng để định danh tài khoản và nhận lời mời chuyến đi."
              />
            </div>
          )}

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="cta"
              size="sm"
              isLoading={updateProfileMutation.isPending}
              leftIcon={<Save className="h-4 w-4" />}
            >
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </section>

      {/* Card 2: Password & Security */}
      <section className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
          <Shield className="h-4 w-4 text-[#FF6500]" />
          <span>Đổi mật khẩu</span>
        </div>

        {effectiveProvider === 'GOOGLE' ? (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 leading-relaxed">
            Tài khoản của bạn đăng nhập bằng <strong>Google</strong> nên không sử dụng mật khẩu riêng của ViGo. Bạn có thể quản lý bảo mật mật khẩu trực tiếp trong Tài khoản Google.
          </div>
        ) : (
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Mật khẩu hiện tại"
                isPassword
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Nhập mật khẩu cũ"
                required
              />
              <Input
                label="Mật khẩu mới"
                isPassword
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Tối thiểu 8 ký tự"
                required
              />
              <Input
                label="Xác nhận mật khẩu mới"
                isPassword
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                required
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-slate-500">
                Đổi mật khẩu sẽ tự động đăng xuất tất cả các thiết bị khác để bảo vệ tài khoản.
              </p>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={changePasswordMutation.isPending}
                leftIcon={<KeyRound className="h-4 w-4" />}
              >
                Đổi mật khẩu
              </Button>
            </div>
          </form>
        )}
      </section>

      {/* Card 3: Active Sessions */}
      <section className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <Laptop className="h-4 w-4 text-[#FF6500]" />
              <span>Phiên đăng nhập đang hoạt động ({sessions.length})</span>
            </div>
            <p className="text-xs text-slate-500">
              Kiểm tra các thiết bị đã đăng nhập và thu hồi nếu thấy truy cập lạ.
            </p>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            isLoading={logoutAllMutation.isPending}
            onClick={() => {
              if (confirm('Bạn có chắc muốn đăng xuất khỏi tất cả thiết bị (bao gồm máy này)?')) {
                logoutAllMutation.mutate();
              }
            }}
            leftIcon={<LogOut className="h-4 w-4 text-rose-600" />}
          >
            Đăng xuất tất cả
          </Button>
        </div>

        {isSessionsLoading ? (
          <div className="flex items-center gap-2 text-xs text-slate-500 py-4">
            <Loader2 className="h-4 w-4 animate-spin text-[#FF6500]" />
            <span>Đang tải danh sách phiên đăng nhập...</span>
          </div>
        ) : sessions.length === 0 ? (
          <p className="text-xs text-slate-500 py-2">Không có phiên đăng nhập nào.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="py-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs sm:text-sm font-bold text-slate-800 truncate max-w-md">
                      {s.deviceName || 'Trình duyệt Web'}
                    </span>
                    {s.current && (
                      <Badge variant="orange" size="sm">
                        Thiết bị hiện tại
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Đăng nhập: {formatDateTime(s.createdAt)} • Dùng gần nhất: {formatDateTime(s.lastUsedAt || s.createdAt)}
                  </p>
                </div>

                {!s.current && (
                  <button
                    type="button"
                    disabled={revokeSessionMutation.isPending}
                    onClick={() => revokeSessionMutation.mutate(s.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-1.5 rounded-xl transition-colors shrink-0 cursor-pointer"
                    title="Đăng xuất thiết bị này"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Thu hồi</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
