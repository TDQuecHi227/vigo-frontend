import { axiosClient } from '@/lib/axiosClient';
import type {
  CommentResponse,
  CreateCommentRequest,
  PagedCommentResponse,
  UpdateCommentRequest,
} from '../types/vote.types';

export const commentApi = {
  // GET /trips/{tripId}/items/{itemId}/comments
  async listComments(
    tripId: string,
    itemId: string,
    page = 0,
    size = 50
  ): Promise<CommentResponse[]> {
    const response = await axiosClient.get<PagedCommentResponse>(
      `/trips/${tripId}/items/${itemId}/comments`,
      { params: { page, size } }
    );
    return response.data?.content || [];
  },

  // POST /trips/{tripId}/items/{itemId}/comments
  async createComment(
    tripId: string,
    itemId: string,
    data: CreateCommentRequest
  ): Promise<CommentResponse> {
    const response = await axiosClient.post<CommentResponse>(
      `/trips/${tripId}/items/${itemId}/comments`,
      data
    );
    return response.data;
  },

  // PATCH /trips/{tripId}/comments/{commentId}
  async updateComment(
    tripId: string,
    commentId: string,
    data: UpdateCommentRequest
  ): Promise<CommentResponse> {
    const response = await axiosClient.patch<CommentResponse>(
      `/trips/${tripId}/comments/${commentId}`,
      data
    );
    return response.data;
  },

  // DELETE /trips/{tripId}/comments/{commentId}?expectedVersion=...
  async deleteComment(
    tripId: string,
    commentId: string,
    expectedVersion: number
  ): Promise<void> {
    await axiosClient.delete(`/trips/${tripId}/comments/${commentId}`, {
      params: { expectedVersion },
    });
  },
};
