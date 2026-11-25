export type ExpenseCategory =
  | 'FOOD'
  | 'TRANSPORT'
  | 'HOTEL'
  | 'TICKETS'
  | 'SHOPPING'
  | 'OTHER';

export type SplitMethod = 'EQUAL' | 'EXACT';

export interface ExpenseParticipant {
  userId: string;
  displayName: string;
  avatarUrl?: string;
  shareAmount: number;
}

export interface Expense {
  id: string;
  tripId: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  payerId: string;
  payerName: string;
  date: string;
  splitMethod: SplitMethod;
  participants: ExpenseParticipant[];
  note?: string;
  createdAt: string;
}

export interface SettlementDebt {
  id: string;
  fromUserId: string;
  fromName: string;
  toUserId: string;
  toName: string;
  amount: number;
  status: 'PENDING' | 'CONFIRMED';
}

export interface TripFinanceSummary {
  totalBudget: number;
  totalSpent: number;
  remainingBudget: number;
  myPaid: number;
  myShare: number;
  myNetBalance: number; // > 0: nhận lại, < 0: cần trả
}
