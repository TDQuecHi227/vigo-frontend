import { useEffect, useRef, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import type { CreateExpenseRequest, Expense, ExpenseCategory } from '../types/finance.types';
import type { TripMemberResponse } from '@/features/trip/types/trip.types';
import { formatVND } from '@/utils/formatters';
import { parseVndInput, previewEqual } from '../utils/splitPreview';
import {
  ArrowLeft,
  Bed,
  Car,
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  Receipt,
  ShoppingBag,
  Ticket,
  User,
  Users,
  Utensils,
  type LucideIcon,
} from 'lucide-react';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: TripMemberResponse[];
  currentUserId?: string;
  initialExpense?: Expense | null;
  defaultValues?: {
    description?: string;
    category?: ExpenseCategory;
    itineraryItemId?: string;
    expenseDate?: string;
  };
  isSubmitting?: boolean;
  readOnly?: boolean;
  onSubmit: (payload: CreateExpenseRequest) => Promise<void> | void;
  onDelete?: () => Promise<void> | void;
}

type ParticipantMode = 'ALL' | 'CUSTOM_MEMBERS' | 'NONE';

const CATEGORY_TILES: Array<{
  key: ExpenseCategory;
  label: string;
  icon: LucideIcon;
}> = [
  { key: 'HOTEL', label: 'Chỗ ở', icon: Bed },
  { key: 'FOOD', label: 'Ăn uống', icon: Utensils },
  { key: 'TRANSPORT', label: 'Di chuyển', icon: Car },
  { key: 'TICKETS', label: 'Vé tham quan', icon: Ticket },
  { key: 'SHOPPING', label: 'Mua sắm', icon: ShoppingBag },
  { key: 'OTHER', label: 'Khác', icon: Receipt },
];

function memberName(m: TripMemberResponse) {
  return m.displayName?.trim() || m.email?.split('@')[0] || '';
}

export function AddExpenseModal({
  isOpen,
  onClose,
  members,
  currentUserId,
  initialExpense,
  defaultValues,
  isSubmitting = false,
  readOnly = false,
  onSubmit,
  onDelete,
}: AddExpenseModalProps) {
  const [pickingCategory, setPickingCategory] = useState(false);
  const isEdit = !!initialExpense;

  const handleClose = () => {
    setPickingCategory(false);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      maxWidth="md"
      className="!max-w-[460px]"
      title={
        <div className="relative flex items-center justify-center py-0.5 pl-12">
          {pickingCategory && (
            <button
              type="button"
              onClick={() => setPickingCategory(false)}
              className="absolute left-0 p-1.5 rounded-full hover:bg-slate-100 text-ink-primary cursor-pointer"
              aria-label="Quay lại"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <span className="text-lg font-bold text-ink-primary">
            {pickingCategory
              ? 'Chọn danh mục'
              : readOnly
                ? 'Chi tiết chi phí'
                : isEdit
                  ? 'Chỉnh sửa chi phí'
                  : 'Thêm chi phí'}
          </span>
        </div>
      }
    >
      {isOpen && (
        <ExpenseFormBody
          key={`${initialExpense?.id ?? defaultValues?.itineraryItemId ?? 'new'}-${isOpen}`}
          onClose={handleClose}
          members={members}
          currentUserId={currentUserId}
          initialExpense={initialExpense}
          defaultValues={defaultValues}
          isSubmitting={isSubmitting}
          readOnly={readOnly}
          pickingCategory={pickingCategory}
          setPickingCategory={setPickingCategory}
          onSubmit={onSubmit}
          onDelete={onDelete}
        />
      )}
    </Modal>
  );
}

type FormBodyProps = Omit<AddExpenseModalProps, 'isOpen'> & {
  pickingCategory: boolean;
  setPickingCategory: (v: boolean) => void;
};

function ExpenseFormBody({
  onClose,
  members,
  currentUserId,
  initialExpense,
  defaultValues,
  isSubmitting,
  readOnly = false,
  pickingCategory,
  setPickingCategory,
  onSubmit,
  onDelete,
}: FormBodyProps) {
  const [amountInput, setAmountInput] = useState(
    initialExpense ? new Intl.NumberFormat('vi-VN').format(initialExpense.amount) : ''
  );
  const [categoryTile, setCategoryTile] = useState<ExpenseCategory>(() => {
    return initialExpense?.category ?? defaultValues?.category ?? 'TICKETS';
  });
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [title, setTitle] = useState(
    initialExpense?.description ?? defaultValues?.description ?? ''
  );
  const [payerId, setPayerId] = useState(
    initialExpense?.payerId ?? currentUserId ?? members[0]?.userId ?? ''
  );
  const [expenseDate, setExpenseDate] = useState(() =>
    (initialExpense?.expenseDate ?? defaultValues?.expenseDate ?? new Date().toISOString()).slice(
      0,
      10
    )
  );
  const [payerDropdownOpen, setPayerDropdownOpen] = useState(false);
  const payerDropdownRef = useRef<HTMLDivElement>(null);
  const [participantDropdownOpen, setParticipantDropdownOpen] = useState(false);
  const participantDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!payerDropdownOpen && !participantDropdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (payerDropdownRef.current && !payerDropdownRef.current.contains(target)) {
        setPayerDropdownOpen(false);
      }
      if (participantDropdownRef.current && !participantDropdownRef.current.contains(target)) {
        setParticipantDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [payerDropdownOpen, participantDropdownOpen]);

  const [participantMode, setParticipantMode] = useState<ParticipantMode>(() => {
    if (!initialExpense || members.length === 0) return 'ALL';
    if (
      initialExpense.shares.length === 1 &&
      initialExpense.shares[0].memberId === initialExpense.payerId &&
      members.length > 1
    ) {
      return 'NONE';
    }
    if (initialExpense.shares.length !== members.length) {
      return 'CUSTOM_MEMBERS';
    }
    return 'ALL';
  });
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>(() => {
    if (initialExpense && initialExpense.shares.length > 0) {
      const ids = new Set(initialExpense.shares.map((s) => s.memberId));
      const ordered = members.filter((m) => ids.has(m.userId)).map((m) => m.userId);
      if (ordered.length > 0) return ordered;
    }
    return members.map((m) => m.userId);
  });

  const activeCategory =
    CATEGORY_TILES.find((c) => c.key === categoryTile) ?? CATEGORY_TILES[5];
  const CategoryIcon = activeCategory.icon;

  const amountNumber = parseVndInput(amountInput);
  const effectiveMembers = members.filter((m) => selectedUserIds.includes(m.userId));
  const equalPreview = previewEqual(amountNumber, effectiveMembers.length);

  const selfId = currentUserId || payerId || members[0]?.userId || '';

  const handleSelectParticipantMode = (mode: ParticipantMode) => {
    setParticipantMode(mode);
    if (mode === 'CUSTOM_MEMBERS') {
      setSelectedUserIds(selfId ? [selfId] : []);
    } else if (mode === 'ALL') {
      setSelectedUserIds(members.map((m) => m.userId));
    }
    setParticipantDropdownOpen(false);
  };

  const toggleMember = (userId: string) => {
    const isCurrentlySelected = selectedUserIds.includes(userId);
    const nextIds = isCurrentlySelected
      ? selectedUserIds.filter((id) => id !== userId)
      : [...selectedUserIds, userId];

    setSelectedUserIds(nextIds);

    if (nextIds.length === 1 && nextIds[0] === selfId) {
      setParticipantMode('CUSTOM_MEMBERS');
    } else if (
      nextIds.length === members.length ||
      (!isCurrentlySelected && userId !== selfId)
    ) {
      setParticipantMode('ALL');
    }
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    setAmountInput(raw ? new Intl.NumberFormat('vi-VN').format(parseInt(raw, 10)) : '');
  };

  const canSubmit =
    !isSubmitting &&
    title.trim().length > 0 &&
    amountNumber > 0 &&
    (participantMode === 'NONE' || effectiveMembers.length > 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || !canSubmit) {
      return;
    }
    const isoDate = new Date(`${expenseDate}T12:00:00.000Z`).toISOString();

    const payload: CreateExpenseRequest = {
      description: title.trim(),
      amount: amountNumber,
      payerId,
      splitMethod: 'EQUAL',
      category: activeCategory.key,
      expenseDate: isoDate,
      itineraryItemId:
        initialExpense?.itineraryItemId ?? defaultValues?.itineraryItemId ?? undefined,
      participantIds:
        participantMode === 'NONE'
          ? payerId
            ? [payerId]
            : members.slice(0, 1).map((m) => m.userId)
          : effectiveMembers.map((m) => m.userId),
    };
    await onSubmit(payload);
  };

  if (pickingCategory) {
    return (
      <div className="grid grid-cols-3 gap-2.5 pt-2">
        {CATEGORY_TILES.map((cat) => {
          const Icon = cat.icon;
          const isSelected = cat.key === categoryTile;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => {
                setCategoryTile(cat.key);
                setPickingCategory(false);
              }}
              className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border transition-all cursor-pointer ${
                isSelected
                  ? 'bg-secondary-soft border-ink-secondary text-ink-primary'
                  : 'bg-surface border-transparent hover:bg-secondary-soft text-ink-secondary'
              }`}
            >
              <Icon className="h-5 w-5 text-ink-secondary" />
              <span className="text-[11px] font-medium text-ink-primary text-center leading-tight">
                {cat.label}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 pt-1">
      <div className="space-y-3">
        {/* Hàng 1: Số tiền */}
        <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus-within:border-ink-secondary">
          <span className="text-sm font-bold text-ink-primary select-none">₫</span>
          <input
            type="text"
            inputMode="numeric"
            required
            disabled={readOnly}
            value={amountInput}
            onChange={handleAmountChange}
            placeholder="0"
            className="w-full text-sm font-normal text-ink-primary placeholder:text-slate-400 focus:outline-none disabled:bg-transparent"
          />
        </div>

        {/* Hàng 2: Danh mục hoạt động */}
        <button
          type="button"
          disabled={readOnly}
          onClick={() => setPickingCategory(true)}
          className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-left ${
            readOnly ? 'cursor-default' : 'hover:border-ink-secondary transition-colors cursor-pointer'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CategoryIcon className="h-4 w-4 text-ink-secondary shrink-0" />
            <span className="text-sm font-normal text-ink-primary truncate">
              {activeCategory.label}
            </span>
          </div>
          {!readOnly && <ChevronRight className="h-4 w-4 text-ink-secondary shrink-0" />}
        </button>

        {/* Hàng 3: Tên khoản chi / hoạt động */}
        <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus-within:border-ink-secondary">
          <FileText className="h-4 w-4 text-ink-secondary shrink-0" />
          <input
            type="text"
            required
            disabled={readOnly}
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tên khoản chi (vd: Ăn sáng)"
            className="w-full text-sm font-normal text-ink-primary placeholder:text-slate-400 focus:outline-none disabled:bg-transparent"
          />
        </div>

        {/* Hàng 4: Người trả */}
        <div ref={payerDropdownRef} className="relative">
          <button
            type="button"
            disabled={readOnly}
            onClick={() => setPayerDropdownOpen((prev) => !prev)}
            className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white ${
              readOnly ? 'cursor-default' : 'hover:border-ink-secondary transition-colors cursor-pointer'
            }`}
          >
            <div className="flex items-center gap-2.5 shrink-0">
              <User className="h-4 w-4 text-ink-secondary" />
              <span className="text-sm font-bold text-ink-primary">Người trả</span>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              {(() => {
                const selectedPayer = members.find((m) => m.userId === payerId) ?? members[0];
                const name = selectedPayer ? memberName(selectedPayer) : '';
                const label = selectedPayer
                  ? selectedPayer.userId === currentUserId
                    ? name
                      ? `Bạn (${name})`
                      : 'Bạn'
                    : name || selectedPayer.email || selectedPayer.userId
                  : 'Chọn người trả';
                const initial = (name || (selectedPayer?.userId === currentUserId ? 'B' : '?'))
                  .charAt(0)
                  .toUpperCase();
                return (
                  <>
                    {selectedPayer && (
                      <span className="w-6 h-6 rounded-full bg-ink-muted text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                        {initial}
                      </span>
                    )}
                    <span className="text-sm font-normal text-ink-primary truncate">{label}</span>
                    {!readOnly && <ChevronDown className="h-4 w-4 text-ink-secondary shrink-0" />}
                  </>
                );
              })()}
            </div>
          </button>

          {payerDropdownOpen && (
            <div className="mt-1 rounded-xl border border-slate-200 bg-white py-1.5 max-h-[160px] overflow-y-auto">
              {members.map((m) => {
                const name = memberName(m);
                const label =
                  m.userId === currentUserId
                    ? name
                      ? `Bạn (${name})`
                      : 'Bạn'
                    : name || m.email || m.userId;
                const initial = (name || (m.userId === currentUserId ? 'B' : '?'))
                  .charAt(0)
                  .toUpperCase();
                const isSelected = m.userId === payerId;
                return (
                  <button
                    key={m.userId}
                    type="button"
                    onClick={() => {
                      setPayerId(m.userId);
                      setPayerDropdownOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-surface' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-ink-muted text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {initial}
                      </span>
                      <span className="text-sm font-normal text-ink-primary truncate">{label}</span>
                    </div>
                    {isSelected && <Check className="h-4 w-4 text-ink-secondary shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Hàng 5: Người tham gia */}
        <div className="rounded-xl border border-slate-200 bg-white">
          <div ref={participantDropdownRef} className="relative">
            <button
              type="button"
              disabled={readOnly}
              onClick={() => setParticipantDropdownOpen((prev) => !prev)}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl ${
                readOnly ? 'cursor-default' : 'hover:bg-slate-50/60 transition-colors cursor-pointer'
              }`}
            >
              <div className="flex items-center gap-2.5 shrink-0">
                <Users className="h-4 w-4 text-ink-secondary" />
                <span className="text-sm font-bold text-ink-primary">Người tham gia</span>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-normal text-ink-primary truncate">
                  {participantMode === 'ALL'
                    ? 'Mọi người'
                    : participantMode === 'NONE'
                      ? 'Không chia sẻ'
                      : 'Cá nhân'}
                </span>
                {!readOnly && <ChevronDown className="h-4 w-4 text-ink-secondary shrink-0" />}
              </div>
            </button>

            {participantDropdownOpen && (
              <div className="absolute right-2 top-full z-30 mt-1 w-44 rounded-xl border border-slate-100 bg-white py-1.5 shadow-xl">
                {(
                  [
                    ['CUSTOM_MEMBERS', 'Cá nhân'],
                    ['ALL', 'Mọi người'],
                    ['NONE', 'Không chia sẻ'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => handleSelectParticipantMode(mode)}
                    className="w-full px-4 py-2 text-left text-sm font-normal text-ink-primary hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {(participantMode === 'ALL' || participantMode === 'CUSTOM_MEMBERS') && (
            <>
              <div className="px-3.5 pb-2.5 space-y-1.5 max-h-[144px] overflow-y-auto">
                {members.map((m) => {
                  const isSelected = selectedUserIds.includes(m.userId);
                  const name = memberName(m);
                  const isSelf = m.userId === currentUserId;
                  const label = isSelf ? 'Bạn' : name || m.email || m.userId;
                  const initial = (name || (isSelf ? 'B' : '?')).charAt(0).toUpperCase();
                  return (
                    <button
                      key={m.userId}
                      type="button"
                      disabled={readOnly}
                      onClick={() => toggleMember(m.userId)}
                      className={`w-full flex items-center gap-2.5 py-1 text-left ${
                        readOnly ? 'cursor-default' : 'cursor-pointer'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-[#3B5BDB] border-[#3B5BDB] text-white'
                            : 'bg-white border-slate-300'
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <span className="w-7 h-7 rounded-full bg-ink-muted text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {initial}
                      </span>
                      <span className="text-sm font-normal text-ink-primary truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
              {effectiveMembers.length === 0 && (
                <p className="px-3.5 pb-2 text-xs font-medium text-red-600">
                  Phải có ít nhất 1 người tham gia
                </p>
              )}
            </>
          )}
          {(participantMode === 'ALL' || participantMode === 'CUSTOM_MEMBERS') && (
            <div className="border-t border-slate-200 px-3.5 py-2.5 flex items-center justify-between text-xs">
              <span className="font-bold text-ink-secondary">
                {amountNumber > 0 && equalPreview.length > 0
                  ? `${formatVND(equalPreview[equalPreview.length - 1])}/người`
                  : '0₫/người'}
              </span>
              <span className="font-normal text-ink-secondary">{effectiveMembers.length} người</span>
            </div>
          )}
        </div>

        {/* Ngày chi */}
        <div className="px-1 pt-0.5">
          <label
            className={`relative inline-flex items-center gap-1.5 text-xs select-none ${
              readOnly ? 'cursor-default' : 'cursor-pointer'
            }`}
          >
            <span className="font-bold text-ink-secondary">Ngày:</span>
            <span className="font-normal text-ink-secondary">
              {(() => {
                const parts = expenseDate.split('-');
                if (parts.length === 3) {
                  return `${parseInt(parts[2], 10)}/${parseInt(parts[1], 10)}`;
                }
                return expenseDate;
              })()}
            </span>
            {!readOnly && (
              <>
                <ChevronDown className="h-3.5 w-3.5 text-ink-secondary" />
                <input
                  type="date"
                  value={expenseDate}
                  onChange={(e) => {
                    if (e.target.value) setExpenseDate(e.target.value);
                  }}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  aria-label="Chọn ngày chi"
                />
              </>
            )}
          </label>
        </div>
      </div>

      {/* Footer CTA */}
      <div className="pt-[10px] flex items-center justify-center gap-3">
        {readOnly ? (
          <Button
            type="button"
            size="sm"
            onClick={onClose}
            className="rounded-xl px-5 py-2 font-bold bg-primary hover:bg-primary-hover text-white"
          >
            Đóng
          </Button>
        ) : (
          <>
            {initialExpense && onDelete && !confirmingDelete && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setConfirmingDelete(true)}
                className="text-xs font-bold text-red-600 hover:text-red-700 disabled:opacity-50 cursor-pointer"
              >
                Xóa chi phí
              </button>
            )}
            {initialExpense && onDelete && confirmingDelete ? (
              <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50/70 px-3 py-2 text-xs">
                <span className="font-semibold text-red-900">Xóa khoản chi này?</span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isSubmitting}
                    onClick={() => setConfirmingDelete(false)}
                  >
                    Hủy
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    isLoading={isSubmitting}
                    onClick={() => void onDelete()}
                  >
                    Xác nhận xóa
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <Button type="button" variant="ghost" size="sm" onClick={onClose}>
                  Hủy
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={!canSubmit}
                  className="rounded-xl px-5 py-2 font-bold bg-primary hover:bg-primary-hover text-white"
                >
                  {isSubmitting ? 'Đang lưu...' : 'Lưu khoản chi'}
                </Button>
              </>
            )}
          </>
        )}
      </div>
    </form>
  );
}
