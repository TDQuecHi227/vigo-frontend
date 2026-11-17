import { axiosClient } from '@/lib/axiosClient';
import type { PagedResponse } from '@/types/api.types';
import type { Comment } from '../types/interaction.types';
export const commentApi = {
  async list(tripId: string, itemId: string, page: number) { return (await axiosClient.get<PagedResponse<Comment>>(`/trips/${tripId}/items/${itemId}/comments`, { params: { page, size: 20 } })).data; },
  async create(tripId: string, itemId: string, content: string) { return (await axiosClient.post<Comment>(`/trips/${tripId}/items/${itemId}/comments`, { content })).data; },
  async update(tripId: string, id: string, content: string, expectedVersion: number) { return (await axiosClient.patch<Comment>(`/trips/${tripId}/comments/${id}`, { content, expectedVersion })).data; },
  async remove(tripId: string, id: string, expectedVersion: number) { await axiosClient.delete(`/trips/${tripId}/comments/${id}`, { params: { expectedVersion } }); },
};
