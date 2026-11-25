import { useState, useMemo, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTripById, useTripMembers } from '@/features/trip/hooks/useTrips';
import { useAuthStore } from '@/features/auth/stores/authStore';
import type { Expense, ExpenseCategory } from '../types/finance.types';
import { AddExpenseModal } from '../components/AddExpenseModal';
import { SettlementBoard } from '../components/SettlementBoard';
import { formatVND } from '@/utils/formatters';
import { Button } from '@/components/ui/Button';
import {
  ArrowLeft,
  Plus,
  DollarSign,
  Wallet,
  TrendingDown,
  TrendingUp,
  Receipt,
  Utensils,
  Car,
  Building,
  Ticket,
  ShoppingBag,
  MoreHorizontal,
  Trash2,
  Compass,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';

const CATEGORY_ICONS: Record<ExpenseCategory, LucideIcon> = {
  FOOD: Utensils,
  TRANSPORT: Car,
  HOTEL: Building,
  TICKETS: Ticket,
  SHOPPING: ShoppingBag,
  OTHER: MoreHorizontal,
};

const CATEGORY_NAMES: Record<ExpenseCategory, string> = {
  FOOD: 'Ăn uống',
  TRANSPORT: 'Di chuyển',
  HOTEL: 'Lưu trú',
  TICKETS: 'Vé tham quan',
  SHOPPING: 'Mua sắm',
  OTHER: 'Khác',
};

export default function TripExpensesPage() {
  const { tripId = '' } = useParams<{ tripId: string }>();
  const { data: trip, isLoading: isTripLoading } = useTripById(tripId);
  const { data: members = [] } = useTripMembers(tripId);
  const currentUser = useAuthStore((state) => state.user);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Local storage cache for expenses of this trip
  const storageKey = `vigo_expenses_${tripId}`;
  const [expenses, setExpenses] = useState<Expense[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed: Expense[] = JSON.parse(saved);
        return parsed.filter((e) => e.id !== 'exp-1' && e.id !== 'exp-2' && e.id !== 'exp-havana');
      }
    } catch {
      /* ignore localStorage read error */
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(expenses));
    } catch {
      /* ignore localStorage write error */
    }
  }, [expenses, storageKey]);

  const handleAddExpense = (newExp: Expense) => {
    setExpenses((prev) => [newExp, ...prev]);
  };

  const handleDeleteExpense = (expId: string, title: string) => {
    if (confirm(`Bạn có chắc muốn xóa khoản chi "${title}" không?`)) {
      setExpenses((prev) => prev.filter((e) => e.id !== expId));
      toast.success('Đã xóa khoản chi');
    }
  };

  // Metrics summary
  const totalSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const myPaid = useMemo(() => {
    return expenses
      .filter((e) => e.payerId === currentUser?.id)
      .reduce((sum, e) => sum + e.amount, 0);
  }, [expenses, currentUser]);

  const myShare = useMemo(() => {
    let sum = 0;
    expenses.forEach((e) => {
      const part = e.participants.find((p) => p.userId === currentUser?.id);
      if (part) sum += part.shareAmount;
    });
    return sum;
  }, [expenses, currentUser]);

  const netBalance = myPaid - myShare;

  const filteredExpenses = useMemo(() => {
    if (selectedCategory === 'ALL') return expenses;
    return expenses.filter((e) => e.category === selectedCategory);
  }, [expenses, selectedCategory]);

  if (isTripLoading) {
    return (
      <div className="min-h-[60vh] grid place-items-center">
        <div className="flex flex-col items-center gap-3">
          <Compass className="h-8 w-8 text-[#FF6500] animate-spin" />
          <p className="text-sm font-medium text-slate-500">Đang tải dữ liệu chi tiêu...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 text-left">
      {/* Top Header Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <Link to={`/trips/${tripId}`}>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              className="text-xs"
            >
              Về Lịch trình
            </Button>
          </Link>
          <div className="h-4 w-[1px] bg-slate-300" />
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <DollarSign className="h-6 w-6 text-[#FF6500]" />
              Chi Tiêu & Quyết Toán — {trip?.name || 'Chuyến đi'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Theo dõi ngân sách nhóm, phân bổ chi phí minh bạch và bù trừ công nợ tự động.
            </p>
          </div>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsAddModalOpen(true)}
          leftIcon={<Plus className="h-4 w-4" />}
          className="rounded-full px-4 py-2 font-bold shadow-sm self-start sm:self-auto"
        >
          Thêm khoản chi mới
        </Button>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Spent */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Tổng chi tiêu nhóm</span>
            <Receipt className="h-4 w-4 text-[#FF6500]" />
          </div>
          <p className="text-2xl font-black text-slate-900">{formatVND(totalSpent)}</p>
          <p className="text-[11px] text-slate-400">{expenses.length} khoản chi đã ghi nhận</p>
        </div>

        {/* Budget Remaining */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Ngân sách dự tính</span>
            <Wallet className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">
            {formatVND(trip?.estimatedBudget || 0)}
          </p>
          <p className="text-[11px] text-slate-400">
            Còn lại: {formatVND((trip?.estimatedBudget || 0) - totalSpent)}
          </p>
        </div>

        {/* My Paid */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Bạn đã thanh toán</span>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{formatVND(myPaid)}</p>
          <p className="text-[11px] text-slate-400">Phần bạn chịu: {formatVND(myShare)}</p>
        </div>

        {/* Net Settlement Balance */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Trạng thái công nợ của bạn</span>
            {netBalance >= 0 ? (
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-500" />
            )}
          </div>
          <p
            className={`text-2xl font-black ${
              netBalance > 0
                ? 'text-emerald-600'
                : netBalance < 0
                ? 'text-red-500'
                : 'text-slate-800'
            }`}
          >
            {netBalance > 0 ? `+${formatVND(netBalance)}` : formatVND(netBalance)}
          </p>
          <p className="text-[11px] font-semibold text-slate-500">
            {netBalance > 0
              ? '🎉 Bạn được nhận lại từ nhóm'
              : netBalance < 0
              ? '⚠️ Bạn cần chuyển khoản bù'
              : 'Đã hoàn toàn cân bằng'}
          </p>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Expenses Feed */}
        <div className="lg:col-span-7 space-y-4">
          {/* Filter Bar */}
          <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 no-scrollbar">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs font-bold shrink-0">
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  selectedCategory === 'ALL'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Tất cả ({expenses.length})
              </button>
              {(['FOOD', 'TRANSPORT', 'HOTEL', 'TICKETS'] as ExpenseCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1.5 rounded-lg transition-all ${
                    selectedCategory === cat
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {CATEGORY_NAMES[cat]}
                </button>
              ))}
            </div>
          </div>

          {/* Expenses List */}
          {filteredExpenses.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
              <Receipt className="h-8 w-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">Chưa có khoản chi nào</p>
              <p className="text-xs text-slate-400">
                Nhấn nút "Thêm khoản chi mới" để ghi nhận các chi phí của chuyến đi.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredExpenses.map((exp) => {
                const Icon = CATEGORY_ICONS[exp.category] || MoreHorizontal;
                const isPaidByMe = exp.payerId === currentUser?.id;

                return (
                  <div
                    key={exp.id}
                    className="p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-orange-300 transition-all shadow-xs flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#FF6500] shrink-0">
                        <Icon className="h-5 w-5" />
                      </div>

                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-slate-900 truncate">
                          {exp.title}
                        </h4>
                        <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-slate-700">
                            {exp.payerName} {isPaidByMe && '(Bạn)'}
                          </span>
                          <span>•</span>
                          <span>{exp.date}</span>
                          <span>•</span>
                          <span className="text-[#FF6500] font-medium">
                            Chia {exp.participants.length} người
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <span className="text-base font-black text-slate-900 block">
                          {formatVND(exp.amount)}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatVND(Math.round(exp.amount / exp.participants.length))}/người
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(exp.id, exp.title)}
                        className="p-1.5 rounded-lg text-slate-300 hover:text-red-600 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
                        title="Xóa khoản chi"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Settlement Board */}
        <div className="lg:col-span-5 space-y-4">
          <SettlementBoard
            expenses={expenses}
            members={members}
            currentUserId={currentUser?.id}
          />
        </div>
      </div>

      {/* Add Expense Modal */}
      <AddExpenseModal
        tripId={tripId}
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        members={members}
        currentUserId={currentUser?.id}
        onAddExpense={handleAddExpense}
      />
    </div>
  );
}
