import type { PagedResponse } from '@/types/api.types';

export type AdminUserStatus = 'ACTIVE' | 'LOCKED';

export interface AdminUserResponse {
  id: string;
  displayName: string;
  email: string;
  authProvider: 'LOCAL' | 'GOOGLE' | string;
  status: AdminUserStatus;
  systemRole: 'USER' | 'ADMIN' | string;
  createdAt: string | null;
}

export type AdminTemplateStatus = 'DRAFT' | 'PUBLISHED';

export interface TemplateActivityPayload {
  title: string;
  order: number;
  startTime: string;
  endTime: string;
  note?: string | null;
  placeId?: string | null;
}

export interface TemplateDayPayload {
  dayNumber: number;
  activities: TemplateActivityPayload[];
}

export interface SaveItineraryTemplateRequest {
  name: string;
  description?: string;
  destination: string;
  durationDays: number;
  estimatedBudget: number;
  tags: string[];
  days: TemplateDayPayload[];
}

export interface AdminTemplateResponse {
  id: string;
  name: string;
  description: string;
  destination: string;
  durationDays: number;
  estimatedBudget: number;
  tags: string[];
  days: TemplateDayPayload[];
  status: AdminTemplateStatus;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export type ReportType = 'USER_REPORT' | 'DATA_INCIDENT';
export type ReportTargetType = 'USER' | 'TRIP' | 'COMMENT' | 'EXPENSE';
export type ReportStatus = 'PENDING' | 'PROCESSING' | 'RESOLVED' | 'DISMISSED';

export interface CreateReportRequest {
  type: ReportType;
  targetType: ReportTargetType;
  targetId: string;
  description: string;
}

export interface ReportResponse {
  id: string;
  reporterId: string;
  handledById: string | null;
  type: ReportType;
  targetType: ReportTargetType;
  targetId: string;
  description: string;
  status: ReportStatus;
  resolutionNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface UpdateReportStatusRequest {
  status: ReportStatus;
  resolutionNote?: string;
}

export type AdminPage<T> = PagedResponse<T>;
