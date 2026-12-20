import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Lock,
  RefreshCw,
  Search,
  Shield,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { formatDate } from '@/utils/formatters';
import { getAdminErrorMessage } from '../api/adminApi';
import { useAdminUsers, useUpdateAdminUserStatus } from '../hooks/useAdmin';
import type { AdminUserResponse, AdminUserStatus } from '../types/admin.types';

const PAGE_SIZE = 15;

function parseStatusParam(raw: string | null): AdminUserStatus | undefined {
  if (raw === 'ACTIVE' || raw === 'LOCKED') return raw;
  return undefined;
}

function parsePageParam(raw: string | null): number {
  const num = Number(raw);
  return Number.isInteger(num) && num >= 0 ? num : 0;
}

export default function AdminUsersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentUser = useAuthStore((state) => state.user);

  const statusFilter = parseStatusParam(searchParams.get('status'));
  const page = parsePageParam(searchParams.get('page'));
  const searchQuery = searchParams.get('q') ?? '';

  const [pendingAction, setPendingAction] = useState<{
    user: AdminUserResponse;
    nextStatus: AdminUserStatus;
  } | null>(null);

  const usersQuery = useAdminUsers({
    status: statusFilter,
    page,
    size: PAGE_SIZE,
  });

  const updateStatusMutation = useUpdateAdminUserStatus();

  const updateFilter = (nextStatus?: AdminUserStatus) => {
    const next = new URLSearchParams();
    if (nextStatus) next.set('status', nextStatus);
    if (searchQuery.trim()) next.set('q', searchQuery.trim());
    setSearchParams(next);
  };

  const updateSearch = (nextQ: string) => {
    const next = new URLSearchParams(searchParams);
    if (nextQ) next.set('q', nextQ);
    else next.delete('q');
    setSearchParams(next);
  };

  const goToPage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    if (nextPage > 0) next.set('page', String(nextPage));
    else next.delete('page');
    setSearchParams(next);
  };

  const handleConfirmStatusChange = () => {
    if (!pendingAction) return;
    const { user, nextStatus } = pendingAction;

    updateStatusMutation.mutate(
      { userId: user.id, status: nextStatus },
      {
        onSuccess: (updated) => {
          setPendingAction(null);
          toast.success(
            updated.status === 'LOCKED'
              ? `Đã khóa tài khoản "${updated.displayName}".`
              : `Đã mở khóa tài khoản "${updated.displayName}".`
          );
        },
        onError: (err) => {
          setPendingAction(null);
          toast.error('Không thể cập nhật trạng thái tài khoản', {
            description: getAdminErrorMessage(err),
          });
        },
      }
    );
  };

  const pageData = usersQuery.data;
  const users = pageData?.content ?? [];
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredUsers = normalizedQuery
    ? users.filter(
        (u) =>
          u.displayName?.toLowerCase().includes(normalizedQuery) ||
          u.email?.toLowerCase().includes(normalizedQuery) ||
          u.id.toLowerCase().includes(normalizedQuery)
      )
    : users;
  const totalPages = pageData?.page.totalPages ?? 0;
  const totalElements = pageData?.page.totalElements ?? 0;

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-ink-primary">
            Quản lý tài khoản
          </h1>
          <p className="text-sm text-ink-secondary">
            Theo dõi trạng thái người dùng, khóa hoặc mở khóa tài khoản vi phạm.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc trạng thái tài khoản">
          {(
            [
              { value: undefined, label: 'Tất cả' },
              { value: 'ACTIVE', label: 'Đang hoạt động' },
              { value: 'LOCKED', label: 'Đã khóa' },
            ] as const
          ).map((option) => {
            const active = statusFilter === option.value;
            return (
              <button
                key={option.label}
                type="button"
                onClick={() => updateFilter(option.value)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-white border-primary shadow-2xs'
                    : 'bg-card text-ink-secondary border-border-subtle hover:border-border-default hover:text-ink-primary'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-secondary"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => updateSearch(e.target.value)}
            placeholder="Tìm theo tên, email hoặc mã tài khoản..."
            aria-label="Tìm kiếm tài khoản"
            className="w-full rounded-xl border border-border-default bg-card pl-9 pr-8 py-2 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => updateSearch('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-ink-secondary hover:text-ink-primary cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {normalizedQuery && (
          <span className="text-xs text-ink-secondary">
            Khớp <strong className="text-ink-primary">{filteredUsers.length}</strong> / {users.length} tài khoản trên trang này
          </span>
        )}
      </div>

      {usersQuery.isPending ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-16 rounded-2xl border border-border-subtle bg-card animate-pulse"
            />
          ))}
        </div>
      ) : usersQuery.isError ? (
        <div className="rounded-2xl border border-error/30 bg-error-bg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-error shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-ink-primary">
                Không thể tải danh sách tài khoản
              </h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                {getAdminErrorMessage(usersQuery.error)}
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void usersQuery.refetch()}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Thử lại
          </Button>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="rounded-2xl border border-border-subtle bg-card p-10 text-center space-y-2">
          <Users className="h-8 w-8 text-ink-secondary mx-auto" />
          <p className="text-sm font-semibold text-ink-primary">
            Không có tài khoản nào phù hợp
          </p>
          <p className="text-xs text-ink-secondary">
            {normalizedQuery
              ? 'Thử xóa hoặc đổi từ khóa tìm kiếm trên trang này.'
              : 'Thử đổi bộ lọc trạng thái để xem các tài khoản khác.'}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-border-subtle bg-card overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border-subtle bg-surface/60 text-xs font-semibold text-ink-secondary">
                  <th className="py-3 px-4">Người dùng</th>
                  <th className="py-3 px-4">Đăng nhập</th>
                  <th className="py-3 px-4">Vai trò hệ thống</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4">Ngày tạo</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-sm">
                {filteredUsers.map((item) => {
                  const isSelf = item.id === currentUser?.id;
                  const isTargetAdmin = item.systemRole === 'ADMIN';
                  const isLocked = item.status === 'LOCKED';

                  return (
                    <tr key={item.id} className="hover:bg-surface/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-ink-primary">
                          {item.displayName || 'Chưa đặt tên'}
                        </div>
                        <div className="text-xs text-ink-secondary">{item.email}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant="neutral" size="sm">
                          {item.authProvider || 'LOCAL'}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4">
                        {isTargetAdmin ? (
                          <Badge variant="orange" size="sm">
                            <Shield className="h-3 w-3" />
                            ADMIN
                          </Badge>
                        ) : (
                          <Badge variant="neutral" size="sm">
                            USER
                          </Badge>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {isLocked ? (
                          <Badge variant="danger" size="sm">
                            Đã khóa
                          </Badge>
                        ) : (
                          <Badge variant="success" size="sm">
                            Hoạt động
                          </Badge>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-ink-secondary tabular-nums">
                        {item.createdAt ? formatDate(item.createdAt) : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {isSelf ? (
                          <span className="inline-flex items-center rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-ink-secondary">
                            Tài khoản hiện tại
                          </span>
                        ) : isTargetAdmin ? (
                          <span className="inline-flex items-center rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-ink-secondary">
                            Quản trị viên
                          </span>
                        ) : isLocked ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              setPendingAction({ user: item, nextStatus: 'ACTIVE' })
                            }
                            leftIcon={<Unlock className="h-3.5 w-3.5" />}
                          >
                            Mở khóa
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() =>
                              setPendingAction({ user: item, nextStatus: 'LOCKED' })
                            }
                            leftIcon={<Lock className="h-3.5 w-3.5" />}
                          >
                            Khóa tài khoản
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle bg-surface/40 px-4 py-3 text-xs text-ink-secondary">
            <span>
              Tổng cộng <strong className="text-ink-primary">{totalElements}</strong> tài khoản
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={page <= 0}
                onClick={() => goToPage(page - 1)}
                leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
              >
                Trang trước
              </Button>
              <span className="px-2 font-semibold text-ink-primary tabular-nums">
                Trang {totalPages > 0 ? page + 1 : 1} / {Math.max(1, totalPages)}
              </span>
              <Button
                size="sm"
                variant="secondary"
                disabled={page + 1 >= totalPages}
                onClick={() => goToPage(page + 1)}
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              >
                Trang sau
              </Button>
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(pendingAction)}
        onClose={() => {
          if (!updateStatusMutation.isPending) setPendingAction(null);
        }}
        title={
          pendingAction?.nextStatus === 'LOCKED'
            ? 'Xác nhận khóa tài khoản?'
            : 'Xác nhận mở khóa tài khoản?'
        }
        description={
          pendingAction?.nextStatus === 'LOCKED'
            ? `Tài khoản "${pendingAction.user.displayName}" (${pendingAction.user.email}) sẽ bị đăng xuất khỏi toàn bộ phiên đang hoạt động và không thể đăng nhập cho tới khi được mở khóa.`
            : pendingAction
              ? `Tài khoản "${pendingAction.user.displayName}" (${pendingAction.user.email}) sẽ được khôi phục quyền truy cập.`
              : undefined
        }
        maxWidth="sm"
      >
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button
            variant="secondary"
            disabled={updateStatusMutation.isPending}
            onClick={() => setPendingAction(null)}
          >
            Hủy
          </Button>
          <Button
            variant={pendingAction?.nextStatus === 'LOCKED' ? 'danger' : 'primary'}
            isLoading={updateStatusMutation.isPending}
            onClick={handleConfirmStatusChange}
          >
            {pendingAction?.nextStatus === 'LOCKED' ? 'Khóa tài khoản' : 'Mở khóa'}
          </Button>
        </div>
      </Modal>
    </section>
  );
}
