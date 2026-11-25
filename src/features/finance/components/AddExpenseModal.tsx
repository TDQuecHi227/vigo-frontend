import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import type { Expense, ExpenseCategory, SplitMethod } from '../types/finance.types';
import type { TripMemberResponse } from '@/features/trip/types/trip.types';
import { formatVND } from '@/utils/formatters';
import {
  DollarSign,
  Utensils,
  Car,
  Building,
  Ticket,
  ShoppingBag,
  MoreHorizontal,
  Check,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';

interface AddExpenseModalProps {
  tripId: string;
  isOpen: boolean;
  onClose: () => void;
  members: TripMemberResponse[];
  currentUserId?: string;
  onAddExpense: (expense: Expense) => void;
}

const CATEGORIES: Array<{ key: ExpenseCategory; label: string; icon: LucideIcon }> = [
  { key: 'FOOD', label: 'Ăn uống', icon: Utensils },
  { key: 'TRANSPORT', label: 'Di chuyển', icon: Car },
  { key: 'HOTEL', label: 'Lưu trú', icon: Building },
  { key: 'TICKETS', label: 'Vé tham quan', icon: Ticket },
  { key: 'SHOPPING', label: 'Mua sắm', icon: ShoppingBag },
  { key: 'OTHER', label: 'Khác', icon: MoreHorizontal },
];

export function AddExpenseModal({
  tripId,
  isOpen,
  onClose,
  members,
  currentUserId,
  onAddExpense,
}: AddExpenseModalProps) {
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('FOOD');
  const [payerId, setPayerId] = useState(currentUserId || (members[0]?.userId ?? ''));
  const splitMethod: SplitMethod = 'EQUAL';
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>(
    members.map((m) => m.userId)
  );

  const amountNumber = parseInt(amountInput.replace(/\D/g, '') || '0', 10);

  const toggleMemberSelection = (userId: string) => {
    if (selectedUserIds.includes(userId)) {
      if (selectedUserIds.length === 1) {
        toast.error('Phải có ít nhất 1 người tham gia chia tiền');
        return;
      }
      setSelectedUserIds(selectedUserIds.filter((id) => id !== userId));
    } else {
      setSelectedUserIds([...selectedUserIds, userId]);
    }
  };

  const selectAllMembers = () => {
    setSelectedUserIds(members.map((m) => m.userId));
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    setAmountInput(rawValue ? new Intl.NumberFormat('vi-VN').format(parseInt(rawValue, 10)) : '');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Vui lòng nhập tên khoản chi');
      return;
    }
    if (amountNumber <= 0) {
      toast.error('Vui lòng nhập số tiền hợp lệ lớn hơn 0');
      return;
    }
    if (selectedUserIds.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 người chia tiền');
      return;
    }

    const payer = members.find((m) => m.userId === payerId);
    const payerName = payer?.displayName || payer?.email?.split('@')[0] || 'Người chi';

    const sharePerPerson = Math.round(amountNumber / selectedUserIds.length);

    const participants = selectedUserIds.map((uId) => {
      const mem = members.find((m) => m.userId === uId);
      return {
        userId: uId,
        displayName: mem?.displayName || mem?.email?.split('@')[0] || 'Thành viên',
        avatarUrl: mem?.avatarUrl,
        shareAmount: sharePerPerson,
      };
    });

    const newExpense: Expense = {
      id: `exp-${Date.now()}`,
      tripId,
      title: title.trim(),
      amount: amountNumber,
      category,
      payerId,
      payerName,
      date: new Date().toISOString().split('T')[0],
      splitMethod,
      participants,
      createdAt: new Date().toISOString(),
    };

    onAddExpense(newExpense);
    toast.success('Đã thêm khoản chi thành công!', {
      description: `"${title}" - ${formatVND(amountNumber)}`,
    });
    // Reset form
    setTitle('');
    setAmountInput('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="md"
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#FF6500]">
            <DollarSign className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 leading-snug">
              Thêm Khoản Chi Tiêu Mới
            </h3>
            <p className="text-xs text-slate-500 font-normal">
              Ghi nhận chi phí chung và tự động tính toán bù trừ công nợ nhóm
            </p>
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-1">
        {/* Title & Amount */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-800">
              Tên khoản chi <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Vd: Ăn tối hải sản Năm Đảnh"
              className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-800">
              Số tiền (VNĐ) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={amountInput}
                onChange={handleAmountChange}
                placeholder="0"
                className="w-full text-sm font-bold text-slate-900 px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
              <span className="absolute right-3.5 top-2.5 text-xs font-bold text-slate-400">
                đ
              </span>
            </div>
          </div>
        </div>

        {/* Category Selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-800">Danh mục chi tiêu</label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isSelected = category === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setCategory(cat.key)}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                    isSelected
                      ? 'border-[#FF6500] bg-orange-50/60 text-[#FF6500] shadow-xs'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-4 w-4 mb-1" />
                  <span className="text-[11px] truncate w-full text-center">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Payer Selection */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-800">Ai là người thanh toán?</label>
          <select
            value={payerId}
            onChange={(e) => setPayerId(e.target.value)}
            className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 font-medium text-slate-800"
          >
            {members.map((m) => (
              <option key={m.userId} value={m.userId}>
                {m.displayName || m.email?.split('@')[0]} {m.userId === currentUserId ? '(Bạn)' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Participants & Split Calculation */}
        <div className="space-y-2 pt-1 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#FF6500]" />
              Người cùng chia ({selectedUserIds.length}/{members.length})
            </span>
            <button
              type="button"
              onClick={selectAllMembers}
              className="text-[11px] font-semibold text-orange-600 hover:underline"
            >
              Chọn tất cả
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto pr-1">
            {members.map((m) => {
              const isSelected = selectedUserIds.includes(m.userId);
              const name = m.displayName || m.email?.split('@')[0] || 'Thành viên';
              return (
                <button
                  key={m.userId}
                  type="button"
                  onClick={() => toggleMemberSelection(m.userId)}
                  className={`p-2 rounded-xl border text-left flex items-center justify-between gap-1.5 transition-all text-xs ${
                    isSelected
                      ? 'border-orange-500 bg-orange-50/40 text-slate-900 font-bold'
                      : 'border-slate-200 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  <span className="truncate">{name}</span>
                  {isSelected && <Check className="h-3.5 w-3.5 text-[#FF6500] shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Real-time Calculation Summary */}
          {amountNumber > 0 && selectedUserIds.length > 0 && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
              <span className="text-slate-600 font-medium">Mỗi người chịu phần:</span>
              <span className="font-extrabold text-[#FF6500] text-sm">
                {formatVND(Math.round(amountNumber / selectedUserIds.length))}
              </span>
            </div>
          )}
        </div>

        {/* Bottom CTA */}
        <div className="pt-2 flex items-center justify-end gap-2.5">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Hủy
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            className="rounded-xl px-5 py-2 font-bold"
          >
            Lưu khoản chi
          </Button>
        </div>
      </form>
    </Modal>
  );
}
