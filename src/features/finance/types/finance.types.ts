export type ExpenseCategory =
  | 'FOOD'
  | 'TRANSPORT'
  | 'HOTEL'
  | 'TICKETS'
  | 'SHOPPING'
  | 'OTHER';

export type SplitMethod = 'EQUAL';

export type SettlementStatus = 'PENDING_CONFIRMATION' | 'CONFIRMED' | 'REJECTED';

export const SPLIT_METHOD_LABEL: Record<SplitMethod, string> = {
  EQUAL: 'Chia đều',
};

export interface ExpenseShare {
  memberId: string;
  memberName: string;
  amount: number;
  ratio?: number | null;
}

export interface Expense {
  id: string;
  tripId: string;
  payerId: string;
  payerName: string;
  createdBy?: string | null;
  description: string;
  amount: number;
  splitMethod: SplitMethod;
  category: ExpenseCategory;
  expenseDate: string;
  itineraryItemId?: string | null;
  createdAt: string;
  updatedAt: string;
  shares: ExpenseShare[];
}

export interface ExpenseShareRequest {
  memberId: string;
  amount?: number;
  ratio?: number;
}

export interface CreateExpenseRequest {
  description: string;
  amount: number;
  payerId?: string;
  splitMethod: SplitMethod;
  category?: ExpenseCategory;
  expenseDate?: string;
  itineraryItemId?: string;
  participantIds?: string[];
  shares?: ExpenseShareRequest[];
}

export type UpdateExpenseRequest = CreateExpenseRequest;

export interface MemberBalance {
  userId: string;
  fullName: string;
  role?: 'ORGANIZER' | 'MEMBER' | 'VIEWER' | null;
  totalPaid: number;
  totalShare: number;
  confirmedSent: number;
  confirmedReceived: number;
  netBalance: number; // > 0: được nhận lại, < 0: cần trả
}

export interface SuggestedTransfer {
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  amount: number;
}

export interface TripBalances {
  tripId: string;
  estimatedBudget: number;
  totalSpent: number;
  remainingBudget: number;
  myPaid: number;
  myShare: number;
  myNetBalance: number;
  members: MemberBalance[];
  suggestedTransfers: SuggestedTransfer[];
}

export interface Settlement {
  id: string;
  tripId: string;
  fromMemberId: string;
  fromMemberName: string;
  toMemberId: string;
  toMemberName: string;
  createdBy?: string | null;
  amount: number;
  status: SettlementStatus;
  note?: string | null;
  createAt: string;
  confirmAt?: string | null;
  updatedAt: string;
}

export interface CreateSettlementRequest {
  fromMemberId?: string;
  toMemberId: string;
  amount: number;
  note?: string;
}
