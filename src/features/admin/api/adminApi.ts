import { isAxiosError } from 'axios';
import { axiosClient } from '@/lib/axiosClient';
import type {
  AdminPage,
  AdminTemplateResponse,
  AdminTemplateStatus,
  AdminUserResponse,
  AdminUserStatus,
  ReportResponse,
  ReportStatus,
  SaveItineraryTemplateRequest,
  UpdateReportStatusRequest,
} from '../types/admin.types';

export function extractAdminFieldErrors(error: unknown): Record<string, string> {
  if (!isAxiosError(error)) return {};
  const data = error.response?.data as { errors?: Record<string, string> } | undefined;
  if (data?.errors && typeof data.errors === 'object') {
    return data.errors;
  }
  return {};
}

export function getAdminErrorMessage(
  error: unknown,
  fallback = 'Không thể thực hiện thao tác quản trị.'
): string {
  if (isAxiosError(error)) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return 'Máy chủ phản hồi quá lâu. Vui lòng thử lại sau.';
    }
    if (!error.response) {
      return 'Chưa thể kết nối với máy chủ ViGo. Vui lòng kiểm tra mạng và thử lại.';
    }
    const status = error.response.status;
    if (status === 401) {
      return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
    }
    if (status === 403) {
      return 'Bạn không có quyền quản trị viên để thực hiện thao tác này.';
    }
    const data = error.response.data as
      | { message?: string; detail?: string; errors?: Record<string, string> }
      | undefined;
    if (typeof data?.message === 'string' && data.message.trim()) {
      return data.message;
    }
    if (typeof data?.detail === 'string' && data.detail.trim()) {
      return data.detail;
    }
    if (data?.errors && typeof data.errors === 'object') {
      const firstError = Object.values(data.errors).find(
        (val) => typeof val === 'string' && val.trim()
      );
      if (firstError) return firstError;
    }
    if (status === 404) return 'Không tìm thấy dữ liệu yêu cầu.';
    if (status === 409) return 'Trạng thái dữ liệu đã thay đổi hoặc xung đột.';
    if (status === 400) return 'Dữ liệu gửi lên chưa hợp lệ. Vui lòng kiểm tra lại.';
    return fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

function sanitizeTemplatePayload(
  data: SaveItineraryTemplateRequest
): SaveItineraryTemplateRequest {
  return {
    name: data.name.trim(),
    description: data.description?.trim() ?? '',
    destination: data.destination.trim(),
    durationDays: data.durationDays,
    estimatedBudget: data.estimatedBudget,
    tags: (data.tags ?? []).map((t) => t.trim()).filter(Boolean),
    days: data.days.map((day, dayIdx) => ({
      dayNumber: day.dayNumber || dayIdx + 1,
      activities: day.activities.map((act, actIdx) => {
        const trimmedPlaceId = act.placeId?.trim();
        return {
          title: act.title.trim(),
          order: actIdx + 1,
          startTime: act.startTime,
          endTime: act.endTime,
          note: act.note?.trim() ?? '',
          placeId: trimmedPlaceId ? trimmedPlaceId : null,
        };
      }),
    })),
  };
}

export const adminApi = {
  listUsers: async (
    params: {
      status?: AdminUserStatus;
      page?: number;
      size?: number;
    } = {}
  ): Promise<AdminPage<AdminUserResponse>> => {
    const response = await axiosClient.get<AdminPage<AdminUserResponse>>('/admin/users', {
      params: {
        ...(params.status ? { status: params.status } : {}),
        page: params.page ?? 0,
        size: params.size ?? 15,
      },
    });
    return response.data;
  },

  updateUserStatus: async (
    userId: string,
    status: AdminUserStatus
  ): Promise<AdminUserResponse> => {
    const response = await axiosClient.patch<AdminUserResponse>(
      `/admin/users/${userId}/status`,
      { status }
    );
    return response.data;
  },

  listTemplates: async (
    params: {
      status?: AdminTemplateStatus;
      page?: number;
      size?: number;
    } = {}
  ): Promise<AdminPage<AdminTemplateResponse>> => {
    const response = await axiosClient.get<AdminPage<AdminTemplateResponse>>(
      '/admin/itinerary-templates',
      {
        params: {
          ...(params.status ? { status: params.status } : {}),
          page: params.page ?? 0,
          size: params.size ?? 12,
        },
      }
    );
    return response.data;
  },

  getTemplate: async (templateId: string): Promise<AdminTemplateResponse> => {
    const response = await axiosClient.get<AdminTemplateResponse>(
      `/admin/itinerary-templates/${templateId}`
    );
    return response.data;
  },

  createTemplate: async (
    data: SaveItineraryTemplateRequest
  ): Promise<AdminTemplateResponse> => {
    const response = await axiosClient.post<AdminTemplateResponse>(
      '/admin/itinerary-templates',
      sanitizeTemplatePayload(data)
    );
    return response.data;
  },

  updateTemplate: async (
    templateId: string,
    data: SaveItineraryTemplateRequest
  ): Promise<AdminTemplateResponse> => {
    const response = await axiosClient.put<AdminTemplateResponse>(
      `/admin/itinerary-templates/${templateId}`,
      sanitizeTemplatePayload(data)
    );
    return response.data;
  },

  publishTemplate: async (templateId: string): Promise<AdminTemplateResponse> => {
    const response = await axiosClient.post<AdminTemplateResponse>(
      `/admin/itinerary-templates/${templateId}/publish`
    );
    return response.data;
  },

  unpublishTemplate: async (templateId: string): Promise<AdminTemplateResponse> => {
    const response = await axiosClient.post<AdminTemplateResponse>(
      `/admin/itinerary-templates/${templateId}/unpublish`
    );
    return response.data;
  },

  deleteTemplate: async (templateId: string): Promise<void> => {
    await axiosClient.delete(`/admin/itinerary-templates/${templateId}`);
  },

  listReports: async (
    params: {
      status?: ReportStatus;
      page?: number;
      size?: number;
    } = {}
  ): Promise<AdminPage<ReportResponse>> => {
    const response = await axiosClient.get<AdminPage<ReportResponse>>('/admin/reports', {
      params: {
        ...(params.status ? { status: params.status } : {}),
        page: params.page ?? 0,
        size: params.size ?? 15,
      },
    });
    return response.data;
  },

  updateReportStatus: async (
    reportId: string,
    data: UpdateReportStatusRequest
  ): Promise<ReportResponse> => {
    const response = await axiosClient.patch<ReportResponse>(
      `/admin/reports/${reportId}/status`,
      {
        status: data.status,
        resolutionNote: data.resolutionNote?.trim() ?? '',
      }
    );
    return response.data;
  },
};
