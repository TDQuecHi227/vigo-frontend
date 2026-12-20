import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tripApi } from '../api/tripApi';
import { getTripErrorMessage } from '../api/tripError';
import type {
  CreateTripRequest,
  UpdateTripRequest,
  TripRole,
  CreateTripInvitationRequest,
} from '../types/trip.types';
import { toast } from 'sonner';

export const TRIP_KEYS = {
  all: ['trips'] as const,
  lists: () => [...TRIP_KEYS.all, 'list'] as const,
  list: (page: number, size: number, sort?: string) =>
    [...TRIP_KEYS.lists(), { page, size, sort }] as const,
  details: () => [...TRIP_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...TRIP_KEYS.details(), id] as const,
  members: (id: string) => [...TRIP_KEYS.detail(id), 'members'] as const,
  invitations: (id: string) => [...TRIP_KEYS.detail(id), 'invitations'] as const,
};

export function useTrips(page = 0, size = 10, sort = 'updatedAt,desc') {
  return useQuery({
    queryKey: TRIP_KEYS.list(page, size, sort),
    queryFn: () => tripApi.getTrips(page, size, sort),
  });
}

export function useTripById(tripId: string) {
  return useQuery({
    queryKey: TRIP_KEYS.detail(tripId),
    queryFn: () => tripApi.getTripById(tripId),
    enabled: !!tripId,
  });
}

export function useCreateTrip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateTripRequest) => tripApi.createTrip(data),
    onSuccess: (newTrip) => {
      queryClient.invalidateQueries({ queryKey: TRIP_KEYS.all });
      toast.success('Tạo chuyến đi thành công!', {
        description: `Chuyến đi "${newTrip.name}" đã sẵn sàng để lập kế hoạch.`,
      });
    },
    onError: (error: Error) => {
      toast.error('Không thể tạo chuyến đi', {
        description: getTripErrorMessage(error, 'Vui lòng kiểm tra lại thông tin và thử lại.'),
      });
    },
  });
}

export function useUpdateTrip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ tripId, data }: { tripId: string; data: UpdateTripRequest }) =>
      tripApi.updateTrip(tripId, data),
    onSuccess: (updatedTrip) => {
      queryClient.invalidateQueries({ queryKey: TRIP_KEYS.all });
      queryClient.invalidateQueries({ queryKey: TRIP_KEYS.detail(updatedTrip.id) });
      toast.success('Cập nhật chuyến đi thành công!');
    },
    onError: (error: Error) => {
      toast.error('Lỗi khi cập nhật chuyến đi', {
        description: getTripErrorMessage(error),
      });
    },
  });
}

export function useDeleteTrip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (tripId: string) => tripApi.deleteTrip(tripId),
    onSuccess: (_, tripId) => {
      queryClient.removeQueries({ queryKey: TRIP_KEYS.detail(tripId) });
      queryClient.removeQueries({ queryKey: ['itinerary-route', tripId] });
      queryClient.removeQueries({ queryKey: ['finance', tripId] });
      queryClient.removeQueries({ queryKey: ['photos', tripId] });
      queryClient.removeQueries({ queryKey: ['activity-logs', tripId] });
      queryClient.invalidateQueries({ queryKey: TRIP_KEYS.all });
      toast.success('Đã xóa chuyến đi thành công');
    },
    onError: (error: Error) => {
      toast.error('Không thể xóa chuyến đi', {
        description: getTripErrorMessage(error),
      });
    },
  });
}

export function useTripMembers(tripId: string) {
  return useQuery({
    queryKey: TRIP_KEYS.members(tripId),
    queryFn: () => tripApi.getTripMembers(tripId),
    enabled: !!tripId,
  });
}

export function useUpdateMemberRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tripId,
      memberUserId,
      role,
    }: {
      tripId: string;
      memberUserId: string;
      role: TripRole;
    }) => tripApi.updateMemberRole(tripId, memberUserId, role),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: TRIP_KEYS.members(variables.tripId) });
      toast.success('Cập nhật vai trò thành viên thành công!');
    },
    onError: (error: Error) => {
      toast.error('Không thể cập nhật vai trò', {
        description: getTripErrorMessage(error),
      });
    },
  });
}

export function useRemoveMember() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ tripId, memberUserId }: { tripId: string; memberUserId: string }) =>
      tripApi.removeMember(tripId, memberUserId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: TRIP_KEYS.members(variables.tripId) });
      queryClient.invalidateQueries({ queryKey: TRIP_KEYS.detail(variables.tripId) });
      toast.success('Đã xóa thành viên khỏi chuyến đi');
    },
    onError: (error: Error) => {
      toast.error('Không thể xóa thành viên', {
        description: getTripErrorMessage(error),
      });
    },
  });
}

export function useLeaveTrip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ tripId, successorUserId }: { tripId: string; successorUserId?: string }) =>
      tripApi.leaveTrip(tripId, successorUserId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TRIP_KEYS.all });
      toast.success('Đã rời khỏi chuyến đi');
    },
    onError: (error, { tripId }) => {
      void queryClient.invalidateQueries({ queryKey: TRIP_KEYS.members(tripId) });
      toast.error('Không thể rời chuyến đi', {
        description: getTripErrorMessage(error),
      });
    },
  });
}

export function useTripInvitations(tripId: string) {
  return useQuery({
    queryKey: TRIP_KEYS.invitations(tripId),
    queryFn: () => tripApi.getInvitations(tripId),
    enabled: !!tripId,
  });
}

export function useCreateTripInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tripId,
      data,
    }: {
      tripId: string;
      data: CreateTripInvitationRequest;
    }) => tripApi.createInvitation(tripId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: TRIP_KEYS.invitations(variables.tripId) });
      toast.success('Tạo lời mời tham gia thành công!');
    },
    onError: (error: Error, variables) => {
      void queryClient.invalidateQueries({ queryKey: TRIP_KEYS.members(variables.tripId) });
      void queryClient.invalidateQueries({ queryKey: TRIP_KEYS.detail(variables.tripId) });
      toast.error('Không thể tạo lời mời', {
        description: getTripErrorMessage(error),
      });
    },
  });
}

export function usePreviewInvitation(token: string | null) {
  return useQuery({
    queryKey: ['trip-invitation-preview', token],
    queryFn: () => tripApi.previewInvitation(token!),
    enabled: Boolean(token),
    retry: false,
  });
}

export function useAcceptInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (token: string) => tripApi.acceptInvitation(token),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: TRIP_KEYS.all });
      queryClient.invalidateQueries({ queryKey: TRIP_KEYS.detail(res.tripId) });
    },
    onError: (error: Error, token) => {
      void queryClient.invalidateQueries({ queryKey: ['trip-invitation-preview', token] });
      toast.error('Không thể tham gia chuyến đi', {
        description: getTripErrorMessage(error),
      });
    },
  });
}
