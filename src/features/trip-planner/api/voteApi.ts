import { axiosClient } from '@/lib/axiosClient';
import type {
  AddVoteOptionRequest,
  CastBallotRequest,
  ConfirmVoteRequest,
  ConfirmVoteResponse,
  CreateVoteRequest,
  VoteDeadlineRequest,
  VoteResponse,
  VoteVersionRequest,
} from '../types/vote.types';

export function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export function extractVoteErrorMessage(
  err: unknown,
  fallback: string
): { code?: string; message: string; status?: number } {
  const axiosError = err as {
    response?: {
      status?: number;
      data?: {
        code?: string;
        message?: string;
      };
    };
  };
  const status = axiosError?.response?.status;
  const code = axiosError?.response?.data?.code;
  const message = axiosError?.response?.data?.message || fallback;
  return { code, message, status };
}

export const voteApi = {
  // GET /trips/{tripId}/items/{itemId}/votes
  async listItemVotes(tripId: string, itemId: string): Promise<VoteResponse[]> {
    const response = await axiosClient.get<VoteResponse[]>(
      `/trips/${tripId}/items/${itemId}/votes`
    );
    return response.data || [];
  },

  // GET /trips/{tripId}/votes/{voteId}
  async getVote(tripId: string, voteId: string): Promise<VoteResponse> {
    const response = await axiosClient.get<VoteResponse>(
      `/trips/${tripId}/votes/${voteId}`
    );
    return response.data;
  },

  // POST /trips/{tripId}/items/{itemId}/vote-options
  async addVoteOption(
    tripId: string,
    itemId: string,
    data: AddVoteOptionRequest,
    idempotencyKey = createIdempotencyKey()
  ): Promise<VoteResponse> {
    const response = await axiosClient.post<VoteResponse>(
      `/trips/${tripId}/items/${itemId}/vote-options`,
      data,
      {
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      }
    );
    return response.data;
  },

  // PUT /trips/{tripId}/votes/{voteId}/ballot
  async castBallot(
    tripId: string,
    voteId: string,
    data: CastBallotRequest
  ): Promise<VoteResponse> {
    const response = await axiosClient.put<VoteResponse>(
      `/trips/${tripId}/votes/${voteId}/ballot`,
      data
    );
    return response.data;
  },

  // DELETE /trips/{tripId}/votes/{voteId}/ballot?expectedVersion=...
  async withdrawBallot(
    tripId: string,
    voteId: string,
    expectedVersion: number
  ): Promise<void> {
    await axiosClient.delete(`/trips/${tripId}/votes/${voteId}/ballot`, {
      params: { expectedVersion },
    });
  },

  // PATCH /trips/{tripId}/votes/{voteId}/deadline
  async updateDeadline(
    tripId: string,
    voteId: string,
    data: VoteDeadlineRequest
  ): Promise<VoteResponse> {
    const response = await axiosClient.patch<VoteResponse>(
      `/trips/${tripId}/votes/${voteId}/deadline`,
      data
    );
    return response.data;
  },

  // POST /trips/{tripId}/items/{itemId}/votes
  async createReplacementVote(
    tripId: string,
    itemId: string,
    data: CreateVoteRequest,
    idempotencyKey = createIdempotencyKey()
  ): Promise<VoteResponse> {
    const response = await axiosClient.post<VoteResponse>(
      `/trips/${tripId}/items/${itemId}/votes`,
      data,
      {
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      }
    );
    return response.data;
  },

  // POST /trips/{tripId}/votes/{voteId}/close
  async closeVote(
    tripId: string,
    voteId: string,
    data: VoteVersionRequest,
    idempotencyKey = createIdempotencyKey()
  ): Promise<VoteResponse> {
    const response = await axiosClient.post<VoteResponse>(
      `/trips/${tripId}/votes/${voteId}/close`,
      data,
      {
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      }
    );
    return response.data;
  },

  // POST /trips/{tripId}/votes/{voteId}/reopen
  async reopenVote(
    tripId: string,
    voteId: string,
    data: VoteDeadlineRequest,
    idempotencyKey = createIdempotencyKey()
  ): Promise<VoteResponse> {
    const response = await axiosClient.post<VoteResponse>(
      `/trips/${tripId}/votes/${voteId}/reopen`,
      data,
      {
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      }
    );
    return response.data;
  },

  // POST /trips/{tripId}/votes/{voteId}/confirm
  async confirmVote(
    tripId: string,
    voteId: string,
    data: ConfirmVoteRequest,
    idempotencyKey = createIdempotencyKey()
  ): Promise<ConfirmVoteResponse> {
    const response = await axiosClient.post<ConfirmVoteResponse>(
      `/trips/${tripId}/votes/${voteId}/confirm`,
      data,
      {
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      }
    );
    return response.data;
  },

  // POST /trips/{tripId}/votes/{voteId}/cancel
  async cancelVote(
    tripId: string,
    voteId: string,
    data: VoteVersionRequest,
    idempotencyKey = createIdempotencyKey()
  ): Promise<VoteResponse> {
    const response = await axiosClient.post<VoteResponse>(
      `/trips/${tripId}/votes/${voteId}/cancel`,
      data,
      {
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      }
    );
    return response.data;
  },
};
