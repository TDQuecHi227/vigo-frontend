import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { financeApi } from '../api/financeApi';
import type {
  CreateExpenseRequest,
  CreateSettlementRequest,
  UpdateExpenseRequest,
} from '../types/finance.types';

export const FINANCE_KEYS = {
  all: ['finance'] as const,
  trip: (tripId: string) => ['finance', tripId] as const,
  expenses: (tripId: string) => ['finance', tripId, 'expenses'] as const,
  balances: (tripId: string) => ['finance', tripId, 'balances'] as const,
  settlements: (tripId: string) => ['finance', tripId, 'settlements'] as const,
};

export function useTripExpenses(tripId: string) {
  return useQuery({
    queryKey: FINANCE_KEYS.expenses(tripId),
    queryFn: () => financeApi.getExpenses(tripId),
    enabled: !!tripId,
  });
}

export function useTripBalances(tripId: string) {
  return useQuery({
    queryKey: FINANCE_KEYS.balances(tripId),
    queryFn: () => financeApi.getBalances(tripId),
    enabled: !!tripId,
  });
}

export function useTripSettlements(tripId: string) {
  return useQuery({
    queryKey: FINANCE_KEYS.settlements(tripId),
    queryFn: () => financeApi.getSettlements(tripId),
    enabled: !!tripId,
  });
}

function useInvalidateFinance(tripId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.trip(tripId) });
}

export function useCreateExpense(tripId: string) {
  const invalidate = useInvalidateFinance(tripId);
  return useMutation({
    mutationFn: (data: CreateExpenseRequest) => financeApi.createExpense(tripId, data),
    onSuccess: invalidate,
  });
}

export function useUpdateExpense(tripId: string) {
  const invalidate = useInvalidateFinance(tripId);
  return useMutation({
    mutationFn: ({ expenseId, data }: { expenseId: string; data: UpdateExpenseRequest }) =>
      financeApi.updateExpense(tripId, expenseId, data),
    onSuccess: invalidate,
  });
}

export function useDeleteExpense(tripId: string) {
  const invalidate = useInvalidateFinance(tripId);
  return useMutation({
    mutationFn: (expenseId: string) => financeApi.deleteExpense(tripId, expenseId),
    onSuccess: invalidate,
  });
}

export function useCreateSettlement(tripId: string) {
  const invalidate = useInvalidateFinance(tripId);
  return useMutation({
    mutationFn: (data: CreateSettlementRequest) => financeApi.createSettlement(tripId, data),
    onSuccess: invalidate,
  });
}

export function useConfirmSettlement(tripId: string) {
  const invalidate = useInvalidateFinance(tripId);
  return useMutation({
    mutationFn: (settlementId: string) => financeApi.confirmSettlement(tripId, settlementId),
    onSuccess: invalidate,
  });
}

export function useRejectSettlement(tripId: string) {
  const invalidate = useInvalidateFinance(tripId);
  return useMutation({
    mutationFn: (settlementId: string) => financeApi.rejectSettlement(tripId, settlementId),
    onSuccess: invalidate,
  });
}

export function getFinanceErrorMessage(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { message?: string } } } | undefined;
  return e?.response?.data?.message || fallback;
}
