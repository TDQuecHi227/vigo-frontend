import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { templateKeys } from '@/features/templates/hooks/useTemplates';
import { adminApi } from '../api/adminApi';
import type {
  AdminTemplateStatus,
  AdminUserStatus,
  ReportStatus,
  SaveItineraryTemplateRequest,
  UpdateReportStatusRequest,
} from '../types/admin.types';

export const adminKeys = {
  all: ['admin'] as const,
  users: () => [...adminKeys.all, 'users'] as const,
  userList: (params: { status?: AdminUserStatus; page: number; size: number }) =>
    [...adminKeys.users(), params] as const,
  templates: () => [...adminKeys.all, 'templates'] as const,
  templateList: (params: { status?: AdminTemplateStatus; page: number; size: number }) =>
    [...adminKeys.templates(), params] as const,
  templateDetail: (id: string) => [...adminKeys.templates(), 'detail', id] as const,
  reports: () => [...adminKeys.all, 'reports'] as const,
  reportList: (params: { status?: ReportStatus; page: number; size: number }) =>
    [...adminKeys.reports(), params] as const,
};

export function useAdminUsers(params: {
  status?: AdminUserStatus;
  page: number;
  size: number;
}) {
  return useQuery({
    queryKey: adminKeys.userList(params),
    queryFn: () => adminApi.listUsers(params),
    retry: false,
  });
}

export function useUpdateAdminUserStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, status }: { userId: string; status: AdminUserStatus }) =>
      adminApi.updateUserStatus(userId, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.users() });
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.users() });
    },
  });
}

export function useAdminTemplates(params: {
  status?: AdminTemplateStatus;
  page: number;
  size: number;
}) {
  return useQuery({
    queryKey: adminKeys.templateList(params),
    queryFn: () => adminApi.listTemplates(params),
    retry: false,
  });
}

export function useAdminTemplateDetail(templateId: string | null) {
  return useQuery({
    queryKey: adminKeys.templateDetail(templateId ?? ''),
    queryFn: () => adminApi.getTemplate(templateId!),
    enabled: Boolean(templateId),
    retry: false,
  });
}

export function useCreateAdminTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: SaveItineraryTemplateRequest) => adminApi.createTemplate(data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.templates() });
      void queryClient.invalidateQueries({ queryKey: templateKeys.all });
    },
  });
}

export function useUpdateAdminTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      templateId,
      data,
    }: {
      templateId: string;
      data: SaveItineraryTemplateRequest;
    }) => adminApi.updateTemplate(templateId, data),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.templates() });
      void queryClient.invalidateQueries({
        queryKey: adminKeys.templateDetail(variables.templateId),
      });
      void queryClient.invalidateQueries({ queryKey: templateKeys.all });
    },
  });
}

export function usePublishAdminTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (templateId: string) => adminApi.publishTemplate(templateId),
    onSuccess: (_, templateId) => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.templates() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.templateDetail(templateId) });
      void queryClient.invalidateQueries({ queryKey: templateKeys.all });
    },
  });
}

export function useUnpublishAdminTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (templateId: string) => adminApi.unpublishTemplate(templateId),
    onSuccess: (_, templateId) => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.templates() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.templateDetail(templateId) });
      void queryClient.invalidateQueries({ queryKey: templateKeys.all });
    },
  });
}

export function useDeleteAdminTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (templateId: string) => adminApi.deleteTemplate(templateId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.templates() });
      void queryClient.invalidateQueries({ queryKey: templateKeys.all });
    },
  });
}

export function useAdminReports(params: {
  status?: ReportStatus;
  page: number;
  size: number;
}) {
  return useQuery({
    queryKey: adminKeys.reportList(params),
    queryFn: () => adminApi.listReports(params),
    retry: false,
  });
}

export function useUpdateAdminReportStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      reportId,
      data,
    }: {
      reportId: string;
      data: UpdateReportStatusRequest;
    }) => adminApi.updateReportStatus(reportId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.reports() });
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.reports() });
    },
  });
}
