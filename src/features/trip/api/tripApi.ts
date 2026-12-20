import { axiosClient } from '@/lib/axiosClient';
import type { PagedResponse } from '@/types/api.types';
import type {
  TripResponse,
  CreateTripRequest,
  UpdateTripRequest,
  TripDateRangePreviewRequest,
  TripDateRangePreviewResponse,
  ApplyTripDateRangeRequest,
  TripMemberResponse,
  TripRole,
  TripInvitationResponse,
  CreateTripInvitationRequest,
  CreateTripInvitationResponse,
  TripInvitationPreviewResponse,
  AcceptTripInvitationResponse,
} from '../types/trip.types';

export const tripApi = {
  // GET /trips (Paged)
  async getTrips(page = 0, size = 10, sort = 'updatedAt,desc'): Promise<PagedResponse<TripResponse>> {
    const response = await axiosClient.get<PagedResponse<TripResponse>>('/trips', {
      params: { page, size, sort },
    });
    return response.data;
  },

  // GET /trips/{tripId}
  async getTripById(tripId: string): Promise<TripResponse> {
    const response = await axiosClient.get<TripResponse>(`/trips/${tripId}`);
    return response.data;
  },

  // POST /trips
  async createTrip(data: CreateTripRequest): Promise<TripResponse> {
    const response = await axiosClient.post<TripResponse>('/trips', data);
    return response.data;
  },

  // PATCH /trips/{tripId}
  async updateTrip(tripId: string, data: UpdateTripRequest): Promise<TripResponse> {
    const response = await axiosClient.patch<TripResponse>(`/trips/${tripId}`, data);
    return response.data;
  },

  // DELETE /trips/{tripId}
  async deleteTrip(tripId: string): Promise<string> {
    const response = await axiosClient.delete<string>(`/trips/${tripId}`);
    return response.data;
  },

  // POST /trips/{tripId}/date-range/preview
  async previewDateRange(
    tripId: string,
    data: TripDateRangePreviewRequest
  ): Promise<TripDateRangePreviewResponse> {
    const response = await axiosClient.post<TripDateRangePreviewResponse>(
      `/trips/${tripId}/date-range/preview`,
      data
    );
    return response.data;
  },

  // PATCH /trips/{tripId}/date-range
  async applyDateRange(
    tripId: string,
    data: ApplyTripDateRangeRequest
  ): Promise<TripResponse> {
    const response = await axiosClient.patch<TripResponse>(
      `/trips/${tripId}/date-range`,
      data
    );
    return response.data;
  },

  // GET /trips/{tripId}/members
  async getTripMembers(tripId: string): Promise<TripMemberResponse[]> {
    const response = await axiosClient.get<TripMemberResponse[]>(`/trips/${tripId}/members`);
    return response.data;
  },

  // PATCH /trips/{tripId}/members/{memberUserId}/role
  async updateMemberRole(
    tripId: string,
    memberUserId: string,
    role: TripRole
  ): Promise<TripMemberResponse> {
    const response = await axiosClient.patch<TripMemberResponse>(
      `/trips/${tripId}/members/${memberUserId}/role`,
      { role }
    );
    return response.data;
  },

  // DELETE /trips/{tripId}/members/{memberUserId}
  async removeMember(tripId: string, memberUserId: string): Promise<string> {
    const response = await axiosClient.delete<string>(`/trips/${tripId}/members/${memberUserId}`);
    return response.data;
  },

  // DELETE /trips/{tripId}/members/me
  async leaveTrip(tripId: string, successorUserId?: string): Promise<string> {
    const response = await axiosClient.delete<string>(`/trips/${tripId}/members/me`, {
      params: successorUserId ? { successorUserId } : undefined,
    });
    return response.data;
  },

  // GET /trips/{tripId}/invitations
  async getInvitations(tripId: string): Promise<TripInvitationResponse[]> {
    const response = await axiosClient.get<TripInvitationResponse[]>(`/trips/${tripId}/invitations`);
    return response.data;
  },

  // POST /trips/{tripId}/invitations
  async createInvitation(
    tripId: string,
    data: CreateTripInvitationRequest
  ): Promise<CreateTripInvitationResponse> {
    const response = await axiosClient.post<CreateTripInvitationResponse>(
      `/trips/${tripId}/invitations`,
      data
    );
    return response.data;
  },

  // POST /trip-invitations/preview
  async previewInvitation(token: string): Promise<TripInvitationPreviewResponse> {
    const response = await axiosClient.post<TripInvitationPreviewResponse>(
      '/trip-invitations/preview',
      { token }
    );
    return response.data;
  },

  // POST /trip-invitations/accept
  async acceptInvitation(token: string): Promise<AcceptTripInvitationResponse> {
    const response = await axiosClient.post<AcceptTripInvitationResponse>(
      '/trip-invitations/accept',
      { token }
    );
    return response.data;
  },
};
