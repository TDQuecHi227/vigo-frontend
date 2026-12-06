import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { TRIP_KEYS } from '@/features/trip/hooks/useTrips';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { templateApi } from '../api/templateApi';
import type { CopyTemplateRequest, TemplateRecommendationParams, TemplateSearchParams } from '../types/template.types';

export const templateKeys = {
  all: ['itinerary-templates'] as const,
  search: (params: TemplateSearchParams) => ['itinerary-templates', 'search', params] as const,
  detail: (id: string) => ['itinerary-templates', 'detail', id] as const,
  recommended: (params: TemplateRecommendationParams) => ['itinerary-templates', 'recommended', params] as const,
};
export function useTemplateSearch(params: TemplateSearchParams, enabled = true) {
  return useQuery({ queryKey: templateKeys.search(params), queryFn: ({ signal }) => templateApi.search(params, signal), enabled, retry: false });
}
export function useTemplateDetail(id: string) {
  return useQuery({ queryKey: templateKeys.detail(id), queryFn: ({ signal }) => templateApi.detail(id, signal), enabled: !!id, retry: false });
}
export function useTemplateRecommendations(params: TemplateRecommendationParams) {
  return useQuery({ queryKey: templateKeys.recommended(params), queryFn: ({ signal }) => templateApi.recommended(params, signal), retry: false, staleTime: 120_000 });
}
export function useCopyTemplate(id: string) {
  const client = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: async (body: CopyTemplateRequest) => {
      const userId = useAuthStore.getState().user?.id;
      if (!userId || !useAuthStore.getState().isAuthenticated) throw new Error('Vui lòng đăng nhập để tạo chuyến đi.');
      const trip = await templateApi.copy(id, body);
      if (!trip.id) throw new Error('Máy chủ chưa trả về mã chuyến đi. Hãy kiểm tra Chuyến đi của tôi trước khi thử lại.');
      return { trip, userId };
    }, retry: false,
    onSuccess: ({ trip, userId }) => {
      if (useAuthStore.getState().user?.id !== userId || !useAuthStore.getState().isAuthenticated) return;
      client.setQueryData(TRIP_KEYS.detail(trip.id), trip);
      void client.invalidateQueries({ queryKey: TRIP_KEYS.lists() });
      toast.success('Đã tạo chuyến đi từ lịch trình mẫu.');
      navigate(`/trips/${trip.id}`, { replace: true });
    },
    onError: () => { void client.invalidateQueries({ queryKey: templateKeys.detail(id) }); },
  });
}
