import { isAxiosError } from 'axios';

export function getTripErrorMessage(error: unknown, fallback = 'Không thể hoàn tất thao tác với chuyến đi.'): string {
  if (isAxiosError(error)) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') return 'Máy chủ phản hồi quá lâu. Vui lòng thử lại sau.';
    if (!error.response) return 'Chưa thể kết nối với máy chủ ViGo. Vui lòng kiểm tra kết nối và thử lại.';
    if (error.response.status === 429) return 'Có quá nhiều yêu cầu. Vui lòng đợi một lúc rồi thử lại.';
    const data = error.response.data;
    if (typeof data?.message === 'string' && data.message.trim()) return data.message;
    if (typeof data?.detail === 'string' && data.detail.trim()) return data.detail;
    return fallback;
  }
  return error instanceof Error ? error.message : fallback;
}
