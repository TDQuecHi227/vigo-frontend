import { isAxiosError } from 'axios';
import type { UserNotification } from '../types/notification.types';

const labels: Record<string, string> = {
  COMMENT_ADDED: 'Bình luận mới',
  VOTE_RESULT: 'Bình chọn địa điểm',
  INVITATION_RECEIVED: 'Lời mời chuyến đi',
  MEMBER_JOINED: 'Thành viên',
  ITINERARY_CHANGED: 'Lịch trình',
  EXPENSE_ADDED: 'Chi phí mới',
  FINANCE_UPDATED: 'Tài chính',
  REPORT_UPDATED: 'Kết quả báo cáo',
};

export const notificationLabel = (type: string) => Object.hasOwn(labels, type) ? labels[type] : 'Thông báo';
export const unreadBadge = (count: number) => count > 99 ? '99+' : String(count);

// Entity IDs are not necessarily itinerary item IDs (for example comment IDs).
// Only link to the trip route that the planner currently supports.
export function notificationTripLink(notification: UserNotification): string | undefined {
  return notification.tripId ? `/trips/${encodeURIComponent(notification.tripId)}` : undefined;
}

export function notificationTime(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? date.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })
    : 'Chưa rõ thời gian';
}

export function notificationErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    if (!error.response) return 'Chưa kết nối được với máy chủ. Vui lòng kiểm tra mạng và thử lại.';
    if (error.response.status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
    if (error.response.status === 403) return 'Bạn không có quyền truy cập thông báo này.';
    if (error.response.status === 404) return 'Không tìm thấy thông báo hoặc máy chủ chưa hỗ trợ tính năng này.';
    if (error.response.status === 429) return 'Có quá nhiều yêu cầu. Vui lòng thử lại sau một lúc.';
    if (error.response.status >= 500) return 'Chưa tải được thông báo từ máy chủ. Vui lòng thử lại.';
    const message = error.response.data?.message || error.response.data?.detail;
    if (typeof message === 'string' && message.trim()) return message;
  }
  return 'Chưa xử lý được thông báo. Vui lòng thử lại.';
}
