import { useState, useMemo, useEffect } from 'react';
import type { Expense, ExpenseCategory } from '@/features/finance/types/finance.types';
import type { TripMemberResponse } from '@/features/trip/types/trip.types';
import { AddExpenseModal } from '@/features/finance/components/AddExpenseModal';
import { SettlementBoard } from '@/features/finance/components/SettlementBoard';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useUpdateTrip } from '@/features/trip/hooks/useTrips';
import {
  Plus,
  Pencil,
  Receipt,
  FileText,
  UserPlus,
  Settings,
  ChevronDown,
  ChevronUp,
  Bed,
  Utensils,
  Car,
  Ticket,
  ShoppingBag,
  MoreHorizontal,
  Trash2,
  DollarSign,
  PieChart,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';

interface TripBudgetSectionProps {
  tripId: string;
  estimatedBudget?: number;
  members: TripMemberResponse[];
  currentUserId?: string;
  onOpenMembersModal?: () => void;
}

const CATEGORY_MAP: Record<ExpenseCategory, { label: string; icon: LucideIcon }> = {
  HOTEL: { label: 'Chỗ ở', icon: Bed },
  FOOD: { label: 'Ăn uống', icon: Utensils },
  TRANSPORT: { label: 'Di chuyển', icon: Car },
  TICKETS: { label: 'Vé tham quan', icon: Ticket },
  SHOPPING: { label: 'Mua sắm', icon: ShoppingBag },
  OTHER: { label: 'Khác', icon: MoreHorizontal },
};

export function TripBudgetSection({
  tripId,
  estimatedBudget = 0,
  members,
  currentUserId,
  onOpenMembersModal,
}: TripBudgetSectionProps) {
  const { mutate: updateTrip } = useUpdateTrip();

  // Storage key for expenses
  const storageKey = `vigo_expenses_${tripId}`;
  const [expenses, setExpenses] = useState<Expense[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed: Expense[] = JSON.parse(saved);
        return parsed.filter(
          (e) => e.id !== 'exp-1' && e.id !== 'exp-2' && e.id !== 'exp-havana'
        );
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

  // UI state
  const [isExpensesCollapsed, setIsExpensesCollapsed] = useState(false);
  const [sortOption, setSortOption] = useState<'DATE_DESC' | 'DATE_ASC' | 'AMOUNT_DESC' | 'AMOUNT_ASC'>('DATE_DESC');

  // Modals
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isSettlementOpen, setIsSettlementOpen] = useState(false);
  const [isEditBudgetOpen, setIsEditBudgetOpen] = useState(false);
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);
  const [newBudgetInput, setNewBudgetInput] = useState(
    estimatedBudget ? new Intl.NumberFormat('en-US').format(estimatedBudget) : '0'
  );

  useEffect(() => {
    if (estimatedBudget === undefined) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        setNewBudgetInput(new Intl.NumberFormat('en-US').format(estimatedBudget));
      }
    });
    return () => {
      active = false;
    };
  }, [estimatedBudget]);

  const totalSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const formatCurrency = (val: number) => {
    return `₫${new Intl.NumberFormat('en-US').format(val)}`;
  };

  const formatDateDisplay = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return `${d.getDate()} thg ${d.getMonth() + 1}`;
    } catch {
      return dateStr;
    }
  };

  const sortedExpenses = useMemo(() => {
    const list = [...expenses];
    if (sortOption === 'DATE_DESC') {
      list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    } else if (sortOption === 'DATE_ASC') {
      list.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    } else if (sortOption === 'AMOUNT_DESC') {
      list.sort((a, b) => b.amount - a.amount);
    } else if (sortOption === 'AMOUNT_ASC') {
      list.sort((a, b) => a.amount - b.amount);
    }
    return list;
  }, [expenses, sortOption]);

  const handleAddExpense = (newExp: Expense) => {
    setExpenses((prev) => [newExp, ...prev]);
  };

  const handleDeleteExpense = (id: string, title: string) => {
    if (confirm(`Bạn có chắc muốn xóa khoản chi "${title}" không?`)) {
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      toast.success('Đã xóa khoản chi');
    }
  };

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const rawNum = parseInt(newBudgetInput.replace(/\D/g, '') || '0', 10);
    if (rawNum <= 0) {
      toast.error('Vui lòng nhập ngân sách hợp lệ');
      return;
    }
    updateTrip(
      {
        tripId,
        data: { estimatedBudget: rawNum },
      },
      {
        onSuccess: () => {
          setIsEditBudgetOpen(false);
          toast.success('Đã cập nhật ngân sách chuyến đi!');
        },
      }
    );
  };

  // Category breakdown for Analytics
  const categoryBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + e.amount;
    });
    return Object.entries(map).map(([cat, amount]) => ({
      category: cat as ExpenseCategory,
      amount,
      percentage: totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0,
    }));
  }, [expenses, totalSpent]);

  return (
    <div className="space-y-6 pb-12 scroll-mt-6" id="budget-section">
      {/* 1. Header: Title + CTA */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl sm:text-[28px] font-black text-slate-900 tracking-tight">
          Lập ngân sách
        </h2>

        <button
          type="button"
          onClick={() => setIsAddExpenseOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full bg-[#FF6500] hover:bg-[#E55A00] text-white text-xs sm:text-sm font-bold shadow-sm transition-all hover:shadow-md active:scale-95 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Thêm chi phí</span>
        </button>
      </div>

      {/* 2. Main Budget Card */}
      <div className="bg-[#F4F5F7] rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6 select-none">
        {/* Left Side: Big Amount + Action Pills */}
        <div className="space-y-4">
          <div className="text-3xl sm:text-[40px] font-black text-slate-900 tracking-tight">
            {formatCurrency(totalSpent > 0 ? totalSpent : estimatedBudget || 0)}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => setIsEditBudgetOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-200/70 hover:bg-slate-300/80 text-slate-800 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
            >
              <Pencil className="h-3.5 w-3.5 text-slate-600" />
              <span>Đặt ngân sách</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSettlementOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-200/70 hover:bg-slate-300/80 text-slate-800 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
            >
              <Receipt className="h-3.5 w-3.5 text-slate-600" />
              <span>Số dư nhóm</span>
            </button>
          </div>
        </div>

        {/* Right Side: Quick Action Links */}
        <div className="flex flex-col space-y-2.5 text-xs font-semibold text-slate-700">
          <button
            type="button"
            onClick={() => setIsAnalyticsOpen(true)}
            className="flex items-center gap-2 hover:text-orange-600 transition-colors text-left cursor-pointer"
          >
            <FileText className="h-4 w-4 text-slate-500" />
            <span>Xem phân tích chi tiêu</span>
          </button>

          <button
            type="button"
            onClick={onOpenMembersModal}
            className="flex items-center gap-2 hover:text-orange-600 transition-colors text-left cursor-pointer"
          >
            <UserPlus className="h-4 w-4 text-slate-500" />
            <span>Thêm bạn đồng hành</span>
          </button>

          <button
            type="button"
            onClick={() => setIsEditBudgetOpen(true)}
            className="flex items-center gap-2 hover:text-orange-600 transition-colors text-left cursor-pointer"
          >
            <Settings className="h-4 w-4 text-slate-500" />
            <span>Cài đặt</span>
          </button>
        </div>
      </div>

      {/* 3. Chi phí Sub-header + Sort Dropdown */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={() => setIsExpensesCollapsed(!isExpensesCollapsed)}
          className="flex items-center gap-2 text-base sm:text-lg font-bold text-slate-900 cursor-pointer select-none group"
        >
          {isExpensesCollapsed ? (
            <ChevronUp className="h-5 w-5 text-slate-600 group-hover:text-slate-900 transition-transform" />
          ) : (
            <ChevronDown className="h-5 w-5 text-slate-600 group-hover:text-slate-900 transition-transform" />
          )}
          <span>Chi phí</span>
          <span className="text-xs font-normal text-slate-400">({expenses.length})</span>
        </button>

        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <span className="font-medium text-slate-500">Xếp:</span>
          <select
            value={sortOption}
            onChange={(e) =>
              setSortOption(
                e.target.value as
                  | 'DATE_DESC'
                  | 'DATE_ASC'
                  | 'AMOUNT_DESC'
                  | 'AMOUNT_ASC'
              )
            }
            className="font-bold text-slate-800 bg-transparent border-0 cursor-pointer focus:outline-none focus:ring-0 pr-2 hover:text-orange-600 transition-colors text-xs"
          >
            <option value="DATE_DESC">Ngày (mới nhất trước)</option>
            <option value="DATE_ASC">Ngày (cũ nhất trước)</option>
            <option value="AMOUNT_DESC">Số tiền (cao đến thấp)</option>
            <option value="AMOUNT_ASC">Số tiền (thấp đến cao)</option>
          </select>
        </div>
      </div>

      {/* 4. Expense Items List */}
      {!isExpensesCollapsed && (
        <div className="space-y-2.5">
          {sortedExpenses.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-xs text-slate-400 space-y-1">
              <DollarSign className="h-6 w-6 text-slate-300 mx-auto" />
              <p className="font-semibold text-slate-600">Chưa có khoản chi nào.</p>
              <p>Bấm nút "+ Thêm chi phí" ở trên để ghi nhận khoản chi đầu tiên.</p>
            </div>
          ) : (
            sortedExpenses.map((exp) => {
              const catInfo = CATEGORY_MAP[exp.category] || CATEGORY_MAP.OTHER;
              const Icon = catInfo.icon;
              const payer = members.find((m) => m.userId === exp.payerId);
              const payerName = payer?.displayName || exp.payerName || 'TH';
              const initial = payerName.charAt(0).toUpperCase();

              return (
                <div
                  key={exp.id}
                  className="p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-slate-300 transition-all flex items-center justify-between gap-3 group/item shadow-2xs"
                >
                  {/* Left: Icon + Title + Date/Category */}
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200/60 flex items-center justify-center text-slate-600 shrink-0">
                      <Icon className="h-5 w-5" />
                    </div>

                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-slate-900 truncate">
                        {exp.title}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {formatDateDisplay(exp.date)} • {catInfo.label}
                      </p>
                    </div>
                  </div>

                  {/* Right: Amount + Payer Avatar */}
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <span className="text-sm sm:text-base font-bold text-slate-900 block">
                        {formatCurrency(exp.amount)}
                      </span>
                    </div>

                    {/* Payer Avatar Tag */}
                    <div
                      className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center justify-center shrink-0 shadow-2xs"
                      title={`Thanh toán bởi: ${payerName}`}
                    >
                      {initial}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteExpense(exp.id, exp.title)}
                      className="p-1 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors opacity-0 group-hover/item:opacity-100"
                      title="Xóa khoản chi"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* MODAL: Thêm chi phí */}
      <AddExpenseModal
        tripId={tripId}
        isOpen={isAddExpenseOpen}
        onClose={() => setIsAddExpenseOpen(false)}
        members={members}
        currentUserId={currentUserId}
        onAddExpense={handleAddExpense}
      />

      {/* MODAL: Bảng quyết toán Số dư nhóm */}
      <Modal
        isOpen={isSettlementOpen}
        onClose={() => setIsSettlementOpen(false)}
        maxWidth="lg"
        title={
          <div className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-[#FF6500]" />
            <span className="text-lg font-bold text-slate-900">Số Dư Nhóm & Quyết Toán</span>
          </div>
        }
      >
        <div className="space-y-4 pt-1">
          <SettlementBoard
            expenses={expenses}
            members={members}
            currentUserId={currentUserId}
          />
        </div>
      </Modal>

      {/* MODAL: Đặt ngân sách */}
      <Modal
        isOpen={isEditBudgetOpen}
        onClose={() => setIsEditBudgetOpen(false)}
        maxWidth="sm"
        title="Đặt Ngân Sách Dự Tính"
      >
        <form onSubmit={handleSaveBudget} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-800">
              Tổng ngân sách dự tính cho chuyến đi (VNĐ)
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={newBudgetInput}
                onChange={(e) => {
                  const raw = e.target.value.replace(/\D/g, '');
                  setNewBudgetInput(raw ? new Intl.NumberFormat('en-US').format(parseInt(raw, 10)) : '');
                }}
                className="w-full text-base font-bold text-slate-900 px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
              <span className="absolute right-3.5 top-3 text-xs font-bold text-slate-400">
                ₫
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Ngân sách này sẽ hiển thị làm mốc đối chiếu chi tiêu cho toàn bộ chuyến đi.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsEditBudgetOpen(false)}
            >
              Hủy
            </Button>
            <Button type="submit" variant="primary" size="sm" className="font-bold">
              Lưu ngân sách
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Xem phân tích chi tiêu */}
      <Modal
        isOpen={isAnalyticsOpen}
        onClose={() => setIsAnalyticsOpen(false)}
        maxWidth="md"
        title={
          <div className="flex items-center gap-2">
            <PieChart className="h-5 w-5 text-[#FF6500]" />
            <span className="text-lg font-bold text-slate-900">Phân Tích Chi Tiêu Nhóm</span>
          </div>
        }
      >
        <div className="space-y-4 pt-1">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600">Tổng đã chi:</span>
            <span className="text-lg font-black text-slate-900">{formatCurrency(totalSpent)}</span>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-700">Tỷ lệ theo danh mục:</h4>
            {categoryBreakdown.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">Chưa có dữ liệu chi tiêu.</p>
            ) : (
              categoryBreakdown.map((item) => {
                const cat = CATEGORY_MAP[item.category] || CATEGORY_MAP.OTHER;
                return (
                  <div key={item.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">{cat.label}</span>
                      <span className="font-bold text-slate-900">
                        {formatCurrency(item.amount)} ({item.percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-[#FF6500] rounded-full transition-all duration-300"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
