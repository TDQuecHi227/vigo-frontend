import { axiosClient } from '@/lib/axiosClient';
import type {
  CreateExpenseRequest,
  CreateSettlementRequest,
  Expense,
  Settlement,
  TripBalances,
  UpdateExpenseRequest,
} from '../types/finance.types';

export const financeApi = {
  async getExpenses(tripId: string): Promise<Expense[]> {
    const res = await axiosClient.get<Expense[]>(`/trips/${tripId}/expenses`);
    return res.data;
  },

  async createExpense(tripId: string, data: CreateExpenseRequest): Promise<Expense> {
    const res = await axiosClient.post<Expense>(`/trips/${tripId}/expenses`, data);
    return res.data;
  },

  async updateExpense(
    tripId: string,
    expenseId: string,
    data: UpdateExpenseRequest
  ): Promise<Expense> {
    const res = await axiosClient.put<Expense>(`/trips/${tripId}/expenses/${expenseId}`, data);
    return res.data;
  },

  async deleteExpense(tripId: string, expenseId: string): Promise<void> {
    await axiosClient.delete(`/trips/${tripId}/expenses/${expenseId}`);
  },

  async getBalances(tripId: string): Promise<TripBalances> {
    const res = await axiosClient.get<TripBalances>(`/trips/${tripId}/balances`);
    return res.data;
  },

  async getSettlements(tripId: string): Promise<Settlement[]> {
    const res = await axiosClient.get<Settlement[]>(`/trips/${tripId}/settlements`);
    return res.data;
  },

  async createSettlement(tripId: string, data: CreateSettlementRequest): Promise<Settlement> {
    const res = await axiosClient.post<Settlement>(`/trips/${tripId}/settlements`, data);
    return res.data;
  },

  async confirmSettlement(tripId: string, settlementId: string): Promise<Settlement> {
    const res = await axiosClient.patch<Settlement>(
      `/trips/${tripId}/settlements/${settlementId}/confirm`
    );
    return res.data;
  },

  async rejectSettlement(tripId: string, settlementId: string): Promise<Settlement> {
    const res = await axiosClient.patch<Settlement>(
      `/trips/${tripId}/settlements/${settlementId}/reject`
    );
    return res.data;
  },
};
