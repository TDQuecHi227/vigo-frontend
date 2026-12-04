import { useState, useMemo } from 'react';
import type { Expense, SettlementDebt } from '../types/finance.types';
import type { TripMemberResponse } from '@/features/trip/types/trip.types';
import { formatVND } from '@/utils/formatters';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Sparkles,
  Check,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';

interface SettlementBoardProps {
  expenses: Expense[];
  members: TripMemberResponse[];
  currentUserId?: string;
}

export function SettlementBoard({
  expenses,
  members,
  currentUserId,
}: SettlementBoardProps) {
  // Store manual confirm state for settlements
  const [confirmedDebtIds, setConfirmedDebtIds] = useState<Record<string, boolean>>({});

  // Compute Debt Simplification Algorithm
  const calculatedDebts = useMemo<SettlementDebt[]>(() => {
    if (expenses.length === 0 || members.length < 2) return [];

    // 1. Calculate net balance for each user: paid - consumed
    const balanceMap: Record<string, number> = {};
    const nameMap: Record<string, string> = {};

    members.forEach((m) => {
      balanceMap[m.userId] = 0;
      nameMap[m.userId] = m.displayName || m.email?.split('@')[0] || 'Thành viên';
    });

    expenses.forEach((exp) => {
      // Payer gets credited
      if (balanceMap[exp.payerId] !== undefined) {
        balanceMap[exp.payerId] += exp.amount;
      }
      // Participants get debited
      exp.participants.forEach((p) => {
        if (balanceMap[p.userId] !== undefined) {
          balanceMap[p.userId] -= p.shareAmount;
        }
      });
    });

    // 2. Separate into debtors and creditors
    const debtors: Array<{ userId: string; amount: number }> = [];
    const creditors: Array<{ userId: string; amount: number }> = [];

    Object.entries(balanceMap).forEach(([userId, net]) => {
      // Round to avoid tiny floating point issues
      const rounded = Math.round(net);
      if (rounded < -100) {
        debtors.push({ userId, amount: -rounded });
      } else if (rounded > 100) {
        creditors.push({ userId, amount: rounded });
      }
    });

    // Sort descending
    debtors.sort((a, b) => b.amount - a.amount);
    creditors.sort((a, b) => b.amount - a.amount);

    const debts: SettlementDebt[] = [];
    let dIdx = 0;
    let cIdx = 0;

    // 3. Greedy match debtors to creditors
    while (dIdx < debtors.length && cIdx < creditors.length) {
      const debtor = debtors[dIdx];
      const creditor = creditors[cIdx];
      const settleAmount = Math.min(debtor.amount, creditor.amount);

      if (settleAmount > 0) {
        const debtId = `debt-${debtor.userId}-${creditor.userId}`;
        debts.push({
          id: debtId,
          fromUserId: debtor.userId,
          fromName: nameMap[debtor.userId] || 'Thành viên',
          toUserId: creditor.userId,
          toName: nameMap[creditor.userId] || 'Thành viên',
          amount: settleAmount,
          status: confirmedDebtIds[debtId] ? 'CONFIRMED' : 'PENDING',
        });
      }

      debtor.amount -= settleAmount;
      creditor.amount -= settleAmount;

      if (debtor.amount <= 100) dIdx++;
      if (creditor.amount <= 100) cIdx++;
    }

    return debts;
  }, [expenses, members, confirmedDebtIds]);

  const toggleConfirmDebt = (debtId: string) => {
    setConfirmedDebtIds((prev) => {
      const isCurrentlyConfirmed = !!prev[debtId];
      const nextState = !isCurrentlyConfirmed;
      if (nextState) {
        toast.success('Đã xác nhận thanh toán công nợ thành công!');
      }
      return { ...prev, [debtId]: nextState };
    });
  };

  return (
    <div className="bg-white border border-border-warm rounded-2xl p-5 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-border-warm">
        <div>
          <h3 className="text-base font-extrabold text-ink flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-deep-teal" />
            Bảng Quyết Toán Công Nợ Tối Giản
          </h3>
          <p className="text-xs text-coastal-slate mt-0.5">
            Thuật toán tự động bù trừ đa chiều để giảm thiểu tối đa số lần chuyển khoản giữa các thành viên.
          </p>
        </div>

        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-aqua-mist text-deep-teal border border-aqua-splash tabular-nums">
          {calculatedDebts.length} giao dịch
        </span>
      </div>

      {/* Debts List */}
      {calculatedDebts.length === 0 ? (
        <div className="py-10 text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-consensus-mint text-consensus-emerald flex items-center justify-center mx-auto">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-ink">Tất cả chi phí đã cân bằng!</p>
          <p className="text-xs text-coastal-slate max-w-sm mx-auto">
            Không còn công nợ nào tồn đọng giữa các thành viên hoặc chưa có khoản chi nào được thêm vào.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {calculatedDebts.map((debt) => {
            const isConfirmed = debt.status === 'CONFIRMED';
            const isRelatedToMe =
              debt.fromUserId === currentUserId || debt.toUserId === currentUserId;

            return (
              <div
                key={debt.id}
                className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isConfirmed
                    ? 'border-consensus-border bg-consensus-mint/50 opacity-85'
                    : isRelatedToMe
                    ? 'border-aqua-splash bg-aqua-foam/60 shadow-sm'
                    : 'border-border-warm bg-white hover:border-border-input'
                }`}
              >
                {/* Visual Transfer Flow */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs sm:text-sm font-bold text-ink truncate">
                      {debt.fromName} {debt.fromUserId === currentUserId && '(Bạn)'}
                    </span>

                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-aqua-mist text-deep-teal shrink-0">
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>

                    <span className="text-xs sm:text-sm font-bold text-ink truncate">
                      {debt.toName} {debt.toUserId === currentUserId && '(Bạn)'}
                    </span>
                  </div>
                </div>

                {/* Amount & Actions */}
                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="text-left sm:text-right">
                    <span className="text-sm sm:text-base font-extrabold text-ink tabular-nums">
                      {formatVND(debt.amount)}
                    </span>
                    <div className="text-[10px] text-coastal-slate">
                      {isConfirmed ? (
                        <span className="text-consensus-emerald font-semibold flex items-center gap-1">
                          <Check className="h-3 w-3" /> Đã hoàn tất
                        </span>
                      ) : (
                        <span className="text-deep-teal-hover font-medium flex items-center gap-1">
                          <Clock className="h-3 w-3" /> Chờ thanh toán
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleConfirmDebt(debt.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 ${
                      isConfirmed
                        ? 'bg-sand text-coastal-slate hover:bg-aqua-foam border border-border-warm'
                        : 'bg-consensus-emerald hover:bg-consensus-emerald/90 text-white'
                    }`}
                  >
                    {isConfirmed ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Hoàn tác</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Xác nhận đã trả</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
