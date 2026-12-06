import { axiosClient } from '@/lib/axiosClient';
import type { PagedResponse } from '@/types/api.types';
import type { TripResponse } from '@/features/trip/types/trip.types';
import type { CopyTemplateRequest, ItineraryTemplate, TemplateRecommendationParams, TemplateSearchParams } from '../types/template.types';

export const templateApi = {
  async search(params: TemplateSearchParams, signal?: AbortSignal) {
    return (await axiosClient.get<PagedResponse<ItineraryTemplate>>('/itinerary-templates', { params, signal })).data;
  },
  async recommended(params: TemplateRecommendationParams, signal?: AbortSignal) {
    return (await axiosClient.get<ItineraryTemplate[]>('/itinerary-templates/recommended', { params, signal })).data;
  },
  async detail(id: string, signal?: AbortSignal) {
    return (await axiosClient.get<ItineraryTemplate>(`/itinerary-templates/${encodeURIComponent(id)}`, { signal })).data;
  },
  async copy(id: string, body: CopyTemplateRequest) {
    return (await axiosClient.post<TripResponse>(`/itinerary-templates/${encodeURIComponent(id)}/trips`, body)).data;
  },
};
