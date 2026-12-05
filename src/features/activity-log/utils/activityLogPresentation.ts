import { isAxiosError } from 'axios';
import type { TripMemberResponse } from '@/features/trip/types/trip.types';
import type { TripActivityLog } from '../types/activityLog.types';

const actionLabels: Record<string, string> = {
  ITEM_CREATED: 'Thêm hoạt động',
  ITEM_UPDATED: 'Sửa hoạt động',
  ITEMS_REORDERED: 'Sắp xếp hoạt động',
  ITEM_DELETED: 'Xóa hoạt động',
  DATES_CHANGED: 'Đổi ngày chuyến đi',
  PLACE_CONFIRMED: 'Chốt địa điểm',
  OPTION_ADDED: 'Thêm phương án bình chọn',
  BALLOT_CHANGED: 'Cập nhật lá phiếu',
  BALLOT_WITHDRAWN: 'Rút lá phiếu',
  DEADLINE_CHANGED: 'Đổi hạn bình chọn',
  CLOSED: 'Đóng bình chọn',
  REOPENED: 'Mở lại bình chọn',
  RUNOFF_CREATED: 'Tạo vòng bình chọn tiếp theo',
  CONFIRMED: 'Chốt kết quả bình chọn',
  CANCELLED: 'Hủy bình chọn',
  RESULTS_RECALCULATED: 'Tính lại kết quả bình chọn',
  ROLE_CHANGED: 'Đổi quyền thành viên',
  MEMBER_REMOVED: 'Xóa thành viên khỏi chuyến đi',
  MEMBER_LEFT: 'Rời chuyến đi',
  MEMBER_JOINED: 'Tham gia chuyến đi',
  EXPENSE_CREATED: 'Thêm chi phí',
  EXPENSE_UPDATED: 'Sửa chi phí',
  EXPENSE_DELETED: 'Xóa chi phí',
  SETTLEMENT_CREATED: 'Ghi nhận chuyển khoản',
  SETTLEMENT_CONFIRMED: 'Xác nhận chuyển khoản',
  SETTLEMENT_REJECTED: 'Từ chối xác nhận chuyển khoản',
};

export function activityLogTitle(log: TripActivityLog) {
  if (log.entityType === 'COMMENT_CREATED') return 'Thêm bình luận';
  if (log.entityType === 'COMMENT_UPDATED') return 'Sửa bình luận';
  if (log.entityType === 'COMMENT_DELETED') return 'Xóa bình luận';
  if (Object.hasOwn(actionLabels, log.action)) return actionLabels[log.action];
  if (log.action === 'CREATED') return 'Tạo mới';
  if (log.action === 'UPDATED') return 'Cập nhật';
  if (log.action === 'DELETED') return 'Xóa dữ liệu';
  return 'Cập nhật chuyến đi';
}

export type ActivityLogCategory = 'itinerary' | 'vote' | 'comment' | 'member' | 'finance' | 'other';
export function activityLogCategory(log: TripActivityLog): { key: ActivityLogCategory; label: string } {
  if (log.entityType.startsWith('COMMENT_') || log.entityType === 'COMMENT') return { key: 'comment', label: 'Thảo luận' };
  if (log.entityType === 'VOTE_UPDATED' || log.entityType === 'VOTE') return { key: 'vote', label: 'Bình chọn' };
  if (log.entityType === 'ITINERARY_UPDATED' || log.entityType === 'ITINERARY_ITEM') return { key: 'itinerary', label: 'Lịch trình' };
  if (log.entityType === 'MEMBERSHIP_UPDATED' || log.entityType === 'TRIP_MEMBER') return { key: 'member', label: 'Thành viên' };
  if (['FINANCE_UPDATED', 'EXPENSE', 'SETTLEMENT'].includes(log.entityType)) return { key: 'finance', label: 'Tài chính' };
  return { key: 'other', label: 'Chuyến đi' };
}

export function activityLogActor(actorId: string | null, userId: string | undefined, members: TripMemberResponse[]) {
  if (!actorId) return 'Không rõ người thực hiện';
  if (actorId === userId) return 'Bạn';
  return members.find((member) => member.userId === actorId)?.displayName?.trim() || 'Thành viên';
}

export function activityLogTime(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : 'Chưa rõ thời gian';
}

export function groupActivityLogs(logs: TripActivityLog[]) {
  const groups = new Map<string, { key: string; label: string; logs: TripActivityLog[] }>();
  for (const log of logs) {
    const date = new Date(log.createdAt);
    const valid = Number.isFinite(date.getTime());
    // Group in the same local timezone used to render the time, not by UTC date.
    const key = valid ? `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}` : 'unknown';
    let group = groups.get(key);
    if (!group) {
      group = { key, label: valid ? date.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }) : 'Chưa rõ ngày', logs: [] };
      groups.set(key, group);
    }
    group.logs.push(log);
  }
  return [...groups.values()];
}

export function activityLogErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    if (!error.response) return 'Chưa kết nối được với máy chủ. Vui lòng kiểm tra mạng và thử lại.';
    if (error.response.status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
    if (error.response.status === 403) return 'Bạn không còn quyền xem nhật ký của chuyến đi này.';
    if (error.response.status === 404) return 'Không tìm thấy chuyến đi hoặc máy chủ chưa hỗ trợ nhật ký.';
    if (error.response.status === 429) return 'Có quá nhiều yêu cầu. Vui lòng thử lại sau một lúc.';
    if (error.response.status >= 500) return 'Chưa tải được nhật ký từ máy chủ. Vui lòng thử lại.';
  }
  return 'Chưa tải được nhật ký chuyến đi. Vui lòng thử lại.';
}
