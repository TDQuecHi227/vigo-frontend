import { isAxiosError } from 'axios';
import { axiosClient } from '@/lib/axiosClient';
import type { CreateReportRequest, ReportResponse } from '@/features/admin/types/admin.types';

export function getReportErrorMessage(
  error: unknown,
  fallback = 'Không thể gửi báo cáo vi phạm. Vui lòng thử lại.'
): string {
  if (isAxiosError(error)) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return 'Máy chủ phản hồi quá lâu. Vui lòng thử lại sau.';
    }
    if (!error.response) {
      return 'Chưa thể kết nối với máy chủ ViGo. Vui lòng kiểm tra mạng.';
    }
    const status = error.response.status;
    const data = error.response.data as { message?: string; detail?: string } | undefined;
    const serverMsg =
      (typeof data?.message === 'string' && data.message.trim()) ||
      (typeof data?.detail === 'string' && data.detail.trim()) ||
      '';

    if (status === 409) {
      return serverMsg || 'Bạn đã gửi báo cáo cho nội dung này rồi.';
    }
    if (status === 404) {
      return serverMsg || 'Nội dung bạn báo cáo không còn tồn tại hoặc đã bị xóa.';
    }
    if (status === 400) {
      return serverMsg || 'Thông tin báo cáo chưa hợp lệ. Vui lòng kiểm tra lại.';
    }
    if (status === 401 || status === 403) {
      return serverMsg || 'Vui lòng đăng nhập lại để gửi báo cáo.';
    }
    return serverMsg || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

export const reportApi = {
  createReport: async (payload: CreateReportRequest): Promise<ReportResponse> => {
    const response = await axiosClient.post<ReportResponse>('/reports', {
      type: payload.type,
      targetType: payload.targetType,
      targetId: payload.targetId,
      description: payload.description.trim(),
    });
    return response.data;
  },
};
