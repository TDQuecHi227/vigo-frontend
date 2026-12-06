import { isAxiosError } from 'axios';
import type { CopyTemplateRequest, ItineraryTemplate } from '../types/template.types';

export const templateBudget = (value: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);
export const activityCount = (template: ItineraryTemplate) => template.days.reduce((total, day) => total + day.activities.length, 0);
export function todayInVietnam(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  return ['year', 'month', 'day'].map((type) => parts.find((part) => part.type === type)?.value).join('-');
}
export function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export function templateEndDate(start: string, durationDays: number) {
  if (!isCalendarDate(start)) return '';
  const date = new Date(`${start}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + durationDays - 1);
  return date.toISOString().slice(0, 10);
}
export function copyTemplateInput(values: { name: string; startDate: string; budget: string }): { error?: string; body?: CopyTemplateRequest } {
  const name = values.name.trim();
  if (!name || name.length > 160) return { error: 'Tên chuyến đi phải có từ 1 đến 160 ký tự.' };
  if (!isCalendarDate(values.startDate)) return { error: 'Vui lòng chọn ngày bắt đầu hợp lệ.' };
  const budget = values.budget.trim();
  if (budget && (!/^\d+(?:\.\d+)?$/.test(budget) || !Number.isFinite(Number(budget)) || Number(budget) > Number.MAX_SAFE_INTEGER)) return { error: 'Ngân sách phải là số không âm hợp lệ.' };
  return { body: { name, startDate: values.startDate, ...(budget ? { estimatedBudget: Number(budget) } : {}) } };
}
export function templateErrorMessage(error: unknown) {
  if (isAxiosError(error)) {
    if (!error.response) return 'Chưa kết nối được với máy chủ ViGo. Vui lòng kiểm tra mạng rồi thử lại.';
    if (error.response.status === 404) return 'Lịch trình mẫu này đã bị ẩn, xóa hoặc không còn được xuất bản.';
    if (error.response.status === 401) return 'Vui lòng đăng nhập để tiếp tục.';
    if (error.response.status === 429) return 'Có quá nhiều yêu cầu. Vui lòng thử lại sau một lúc.';
    const message = error.response.data?.message || error.response.data?.detail;
    return typeof message === 'string' ? message : 'Chưa thể tải lịch trình mẫu. Vui lòng thử lại.';
  }
  return error instanceof Error ? error.message : 'Chưa thể tải lịch trình mẫu. Vui lòng thử lại.';
}
