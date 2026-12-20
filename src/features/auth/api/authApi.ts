import { isAxiosError } from 'axios';
import { axiosClient } from '@/lib/axiosClient';
import type { ApiResponse, ApiError } from '@/types/api.types';
import type {
  AuthSession,
  AuthUser,
  LoginRequest,
  RegisterRequest,
  SessionInfo,
  UserProfile,
  VerifyEmailRequest,
} from '../types/auth.types';

async function post<T>(path: string, data: unknown): Promise<T> {
  const response = await axiosClient.post<ApiResponse<T>>(`/auth/${path}`, data);
  if (!response.data.success) throw new Error(response.data.message);
  return response.data.data;
}

export const authApi = {
  login: (data: LoginRequest) => post<AuthSession>('login', data),
  exchangeGoogleCode: (code: string) => post<AuthSession>('google/exchange', { code }),
  register: (data: RegisterRequest) => post<AuthUser>('register', data),
  forgotPassword: (email: string) => post<null>('forgot-password', { email }),
  resetPassword: (token: string, newPassword: string) => post<null>('reset-password', { token, newPassword }),
  verifyEmail: (data: VerifyEmailRequest) => post<null>('verify-email', data),
  resendVerification: (email: string) => post<null>('resend-verification', { email }),
  logout: () => post<null>('logout', {}),
  async getMe() {
    const response = await axiosClient.get<ApiResponse<AuthUser>>('/auth/me');
    if (!response.data.success) throw new Error(response.data.message);
    return response.data.data;
  },
  async getProfile() {
    const response = await axiosClient.get<ApiResponse<UserProfile>>('/users/me');
    if (!response.data.success) throw new Error(response.data.message);
    return response.data.data;
  },
  async updateProfile(displayName: string) {
    const response = await axiosClient.patch<ApiResponse<UserProfile>>('/users/me', { displayName });
    if (!response.data.success) throw new Error(response.data.message);
    return response.data.data;
  },
  changePassword: (currentPassword: string, newPassword: string) =>
    post<null>('change-password', { currentPassword, newPassword }),
  async getSessions(page = 0) {
    const response = await axiosClient.get<ApiResponse<SessionInfo[]>>('/auth/sessions', {
      params: { page },
    });
    if (!response.data.success) throw new Error(response.data.message);
    return response.data.data;
  },
  async revokeSession(sessionId: string) {
    const response = await axiosClient.delete<ApiResponse<null>>(`/auth/sessions/${sessionId}`);
    if (!response.data.success) throw new Error(response.data.message);
    return response.data.data;
  },
  logoutAll: () => post<null>('logout-all', {}),
};

export function getAuthErrorCode(error: unknown): string | undefined {
  return isAxiosError<ApiError>(error) ? error.response?.data?.code : undefined;
}

export function getAuthError(error: unknown): string {
  if (isAxiosError<ApiError>(error)) {
    if (!error.response) return 'Chưa thể kết nối với ViGo. Vui lòng kiểm tra kết nối và thử lại.';
    if (error.response.status === 429) return 'Bạn đã thử quá nhiều lần. Vui lòng đợi một chút rồi thử lại.';
    return error.response.data?.message || 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.';
  }
  return error instanceof Error ? error.message : 'Đã có lỗi xảy ra. Vui lòng thử lại.';
}
