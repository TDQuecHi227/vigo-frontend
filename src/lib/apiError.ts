import { isAxiosError } from 'axios';

export const httpStatus = (error: unknown) => isAxiosError(error) ? error.response?.status : undefined;
export const apiErrorCode = (error: unknown): string | undefined => isAxiosError(error) ? error.response?.data?.code : undefined;
export function errorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    if (!error.response) return 'Chưa thể kết nối với ViGo. Kiểm tra mạng rồi thử lại.';
    if (apiErrorCode(error) === 'INTERACTION_NOT_CONFIGURED') return 'Tính năng thảo luận và bình chọn chưa sẵn sàng trên máy chủ.';
    if (error.response.status === 409) return error.response.data?.message || 'Dữ liệu đã thay đổi. Tải lại và kiểm tra trước khi lưu tiếp.';
    if (error.response.status === 403) return error.response.data?.message || 'Bạn không có quyền thực hiện thao tác này.';
    if (error.response.status === 404) return 'Không tìm thấy dữ liệu hoặc dữ liệu đã bị xóa.';
    if (error.response.status === 429) return 'Có quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.';
    return error.response.data?.message || error.response.data?.detail || 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.';
  }
  return error instanceof Error ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.';
}
