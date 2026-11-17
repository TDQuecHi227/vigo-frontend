import { axiosClient } from '@/lib/axiosClient';
import type { Vote } from '../types/interaction.types';
export interface AddOption { placeId: string; expiresAt?: string; expectedVersion?: number }
export interface LifecycleInput { expectedVersion?: number; expiresAt?: string; expectedItemVersion?: number; optionId?: string; placeIds?: string[] }
export const voteApi = {
  async list(tripId: string, itemId: string) { return (await axiosClient.get<Vote[]>(`/trips/${tripId}/items/${itemId}/votes`)).data; },
  async add(tripId: string, itemId: string, body: AddOption, key: string) { return (await axiosClient.post<Vote>(`/trips/${tripId}/items/${itemId}/vote-options`, body, { headers: { 'Idempotency-Key': key } })).data; },
  async cast(tripId: string, voteId: string, optionId: string, expectedVersion: number) { return (await axiosClient.put<Vote>(`/trips/${tripId}/votes/${voteId}/ballot`, { optionId, expectedVersion })).data; },
  async withdraw(tripId: string, voteId: string, expectedVersion: number) { await axiosClient.delete(`/trips/${tripId}/votes/${voteId}/ballot`, { params: { expectedVersion } }); },
  async deadline(tripId: string, voteId: string, expectedVersion: number, expiresAt: string) { return (await axiosClient.patch<Vote>(`/trips/${tripId}/votes/${voteId}/deadline`, { expectedVersion, expiresAt })).data; },
  async lifecycle(tripId: string, voteId: string, action: string, body: LifecycleInput, key: string) { return (await axiosClient.post<Vote | { vote: Vote; item: { tripId: string; itemId: string; placeId: string; version: number } }>(`/trips/${tripId}/votes/${voteId}/${action}`, body, { headers: { 'Idempotency-Key': key } })).data; },
  async replacement(tripId: string, itemId: string, body: LifecycleInput, key: string) { return (await axiosClient.post<Vote>(`/trips/${tripId}/items/${itemId}/votes`, body, { headers: { 'Idempotency-Key': key } })).data; },
};
