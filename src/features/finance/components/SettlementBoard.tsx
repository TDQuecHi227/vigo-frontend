import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import type { Settlement, TripBalances, SuggestedTransfer } from '../types/finance.types';
import { formatVND } from '@/utils/formatters';
import { parseVndInput } from '../utils/splitPreview';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  History,
  Loader2,
} from 'lucide-react';

type TripRoleLite = 'ORGANIZER' | 'MEMBER' | 'VIEWER' | undefined;

interface SettlementBoardProps {
  balances?: TripBalances;
  settlements: Settlement[];
  currentUserId?: string;
  currentUserRole?: TripRoleLite;
  isLoading?: boolean;
  isBusy?: boolean;
  payingTransfer?: SuggestedTransfer | null;
  onSelectPayingTransfer?: (transfer: SuggestedTransfer | null) => void;
  isHistoryView?: boolean;
  onOpenHistory?: () => void;
  onCreateSettlement: (transfer: SuggestedTransfer) => void;
  onConfirmSettlement: (settlementId: string) => void;
  onRejectSettlement: (settlementId: string) => void;
}

function formatSignedDong(amount: number): string {
  if (amount > 0) return `+${formatVND(amount)}`;
  if (amount < 0) return `-${formatVND(Math.abs(amount))}`;
  return formatVND(0);
}

export function SettlementBoard({
  balances,
  settlements,
  currentUserId,
  currentUserRole,
  isLoading = false,
  isBusy = false,
  payingTransfer = null,
  onSelectPayingTransfer,
  isHistoryView = false,
  onOpenHistory,
  onCreateSettlement,
  onConfirmSettlement,
  onRejectSettlement,
}: SettlementBoardProps) {
  const [activeTab, setActiveTab] = useState<'MY_BALANCE' | 'GROUP_BALANCE'>('MY_BALANCE');
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});
  const [historyFilter, setHistoryFilter] = useState<'ME' | 'GROUP'>('ME');
  const [partialConfirmTarget, setPartialConfirmTarget] = useState<{
    settlement: Settlement;
    owedAmount: number;
  } | null>(null);
  const [confirmActionTarget, setConfirmActionTarget] = useState<{
    mode: 'confirm' | 'reject';
    settlementId: string;
    fromName: string;
    amount: number;
  } | null>(null);

  const canWrite = currentUserRole !== 'VIEWER';
  const transfers = balances?.suggestedTransfers ?? [];
  const members = balances?.members ?? [];

  const toggleExpand = (key: string) => {
    setExpandedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (isLoading && !balances) {
    return (
      <div className="py-10 flex justify-center text-ink-secondary">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  if (payingTransfer) {
    return (
      <PaymentOptionView
        key={`${payingTransfer.fromUserId}-${payingTransfer.toUserId}-${payingTransfer.amount}`}
        transfer={payingTransfer}
        isBusy={isBusy}
        onSubmit={(amount) => onCreateSettlement({ ...payingTransfer, amount })}
      />
    );
  }

  if (isHistoryView) {
    const filteredHistory =
      historyFilter === 'ME'
        ? settlements.filter(
            (s) => s.fromMemberId === currentUserId || s.toMemberId === currentUserId
          )
        : settlements;

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface">
          <button
            type="button"
            onClick={() => setHistoryFilter('ME')}
            className={`py-2 px-3 rounded-lg text-xs sm:text-sm transition-all cursor-pointer ${
              historyFilter === 'ME'
                ? 'bg-card text-ink-primary font-bold shadow-sm'
                : 'text-ink-secondary font-medium hover:text-ink-primary'
            }`}
          >
            Bạn
          </button>
          <button
            type="button"
            onClick={() => setHistoryFilter('GROUP')}
            className={`py-2 px-3 rounded-lg text-xs sm:text-sm transition-all cursor-pointer ${
              historyFilter === 'GROUP'
                ? 'bg-card text-ink-primary font-bold shadow-sm'
                : 'text-ink-secondary font-medium hover:text-ink-primary'
            }`}
          >
            Nhóm
          </button>
        </div>

        {filteredHistory.length === 0 ? (
          <p className="text-xs text-ink-secondary text-center py-6">
            Chưa có giao dịch nào.
          </p>
        ) : (
          <div className="divide-y divide-border-subtle max-h-[55vh] overflow-y-auto">
            {filteredHistory.map((s) => {
              const d = new Date(s.confirmAt || s.createAt);
              const dateStr = isNaN(d.getTime())
                ? ''
                : `${d.getDate()} thg ${d.getMonth() + 1}, ${d.getFullYear()}`;
              const statusNote =
                s.status === 'PENDING_CONFIRMATION'
                  ? ' • Chờ xác nhận'
                  : s.status === 'REJECTED'
                    ? ' • Đã từ chối'
                    : '';

              return (
                <div key={`hist-${s.id}`} className="py-3 flex items-center gap-3">
                  <span className="w-9 h-9 rounded-full bg-ink-muted text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {s.fromMemberName.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-sm font-normal text-ink-primary">
                      {s.fromMemberName} đã trả cho {s.toMemberName}
                    </p>
                    <p className="text-sm font-bold text-ink-primary">{formatVND(s.amount)}</p>
                    <p className="text-xs text-ink-secondary">
                      {dateStr}
                      {statusNote}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const myTransfers = transfers.filter(
    (t) => t.fromUserId === currentUserId || t.toUserId === currentUserId
  );

  const myPayableTransfers = transfers.filter((t) => t.fromUserId === currentUserId);

  const myPendingConfirmations = settlements.filter(
    (s) => s.status === 'PENDING_CONFIRMATION' && s.toMemberId === currentUserId
  );

  const myReceivableTransfers = transfers.filter((t) => t.toUserId === currentUserId);

  const orphanPendingConfirmations = myPendingConfirmations.filter(
    (s) => !myReceivableTransfers.some((t) => t.fromUserId === s.fromMemberId)
  );

  const hasAnyTransactionRow =
    myPayableTransfers.length > 0 ||
    myReceivableTransfers.length > 0 ||
    orphanPendingConfirmations.length > 0;

  return (
    <div className="space-y-4">
      {/* Div 1: Tab Số dư của bạn / Số dư của nhóm */}
      <div className="bg-card border border-border-default rounded-2xl p-4 sm:p-5 shadow-sm space-y-3.5">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface">
          <button
            type="button"
            onClick={() => setActiveTab('MY_BALANCE')}
            className={`py-2 px-3 rounded-lg text-xs sm:text-sm transition-all cursor-pointer ${
              activeTab === 'MY_BALANCE'
                ? 'bg-card text-ink-primary font-bold shadow-sm'
                : 'text-ink-secondary font-medium hover:text-ink-primary'
            }`}
          >
            Số dư của bạn
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('GROUP_BALANCE')}
            className={`py-2 px-3 rounded-lg text-xs sm:text-sm transition-all cursor-pointer ${
              activeTab === 'GROUP_BALANCE'
                ? 'bg-card text-ink-primary font-bold shadow-sm'
                : 'text-ink-secondary font-medium hover:text-ink-primary'
            }`}
          >
            Số dư của nhóm
          </button>
        </div>

        {activeTab === 'MY_BALANCE' ? (
          myTransfers.length === 0 ? (
            <p className="text-xs text-ink-secondary text-center py-4">
              Số dư của bạn đã cân bằng.
            </p>
          ) : (
            <div className="divide-y divide-border-subtle">
              {myTransfers.map((t) => {
                const isReceiving = t.toUserId === currentUserId;
                const otherName = isReceiving ? t.fromUserName : t.toUserName;
                const key = `my-${t.fromUserId}-${t.toUserId}`;
                const isExpanded = !!expandedKeys[key];
                const signedAmount = isReceiving ? t.amount : -t.amount;

                return (
                  <div key={key} className="py-3">
                    <button
                      type="button"
                      onClick={() => toggleExpand(key)}
                      className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-full bg-ink-muted text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {otherName.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-normal text-ink-primary truncate">
                            {isReceiving ? `${otherName} nợ bạn` : `Bạn nợ ${otherName}`}
                          </div>
                          {isExpanded && (
                            <div className="text-xs text-ink-secondary mt-0.5 truncate">
                              {isReceiving
                                ? `Nhận tiền từ: ${otherName}`
                                : `Nợ tiền: ${otherName}`}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-sm font-bold ${
                            isReceiving ? 'text-success' : 'text-error'
                          }`}
                        >
                          {formatSignedDong(signedAmount)}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 text-ink-secondary" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-ink-secondary" />
                        )}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          )
        ) : members.length === 0 ? (
          <p className="text-xs text-ink-secondary text-center py-4">Chưa có dữ liệu thành viên.</p>
        ) : (
          <div className="divide-y divide-border-subtle">
            {members.map((m) => {
              const key = `grp-${m.userId}`;
              const isExpanded = !!expandedKeys[key];
              const isPositive = m.netBalance > 0;
              const isNegative = m.netBalance < 0;
              const fromNames = transfers
                .filter((t) => t.toUserId === m.userId)
                .map((t) => t.fromUserName);
              const toNames = transfers
                .filter((t) => t.fromUserId === m.userId)
                .map((t) => t.toUserName);
              const hasDetails =
                (isPositive && fromNames.length > 0) || (isNegative && toNames.length > 0);

              return (
                <div key={key} className="py-3">
                  <button
                    type="button"
                    disabled={!hasDetails}
                    onClick={() => hasDetails && toggleExpand(key)}
                    className={`w-full flex items-center justify-between gap-3 text-left ${
                      hasDetails ? 'cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-full bg-ink-muted text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {m.fullName.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-normal text-ink-primary truncate">
                          {m.fullName}
                        </div>
                        {isExpanded && isPositive && fromNames.length > 0 && (
                          <div className="text-xs text-ink-secondary mt-0.5 truncate">
                            Nhận tiền từ: {fromNames.join(', ')}
                          </div>
                        )}
                        {isExpanded && isNegative && toNames.length > 0 && (
                          <div className="text-xs text-ink-secondary mt-0.5 truncate">
                            Nợ tiền: {toNames.join(', ')}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-sm font-bold ${
                          isPositive
                            ? 'text-success'
                            : isNegative
                              ? 'text-error'
                              : 'text-ink-secondary'
                        }`}
                      >
                        {formatSignedDong(m.netBalance)}
                      </span>
                      {hasDetails &&
                        (isExpanded ? (
                          <ChevronUp className="h-4 w-4 text-ink-secondary" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-ink-secondary" />
                        ))}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Div 2: Chi tiết giao dịch */}
      <div className="bg-card border border-border-default rounded-2xl p-4 sm:p-5 shadow-sm space-y-3.5">
        <h3 className="text-base font-bold text-ink-primary text-left">Chi tiết giao dịch</h3>

        {!hasAnyTransactionRow ? (
          <p className="text-xs text-ink-secondary text-center py-4">
            Chưa có giao dịch cần thanh toán hoặc xác nhận.
          </p>
        ) : (
          <div className="space-y-3">
            {/* Khoản cần thanh toán: Tên tài khoản -> Người nhận | Số tiền + Thanh toán */}
            {myPayableTransfers.map((t) => {
              const pending = settlements.find(
                (s) =>
                  s.status === 'PENDING_CONFIRMATION' &&
                  s.fromMemberId === t.fromUserId &&
                  s.toMemberId === t.toUserId
              );
              return (
                <div
                  key={`pay-${t.fromUserId}-${t.toUserId}`}
                  className="p-3.5 rounded-xl border border-border-default flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2 min-w-0 text-xs sm:text-sm text-ink-primary">
                    <span className="font-bold truncate">{t.fromUserName}</span>
                    <ArrowRight className="h-4 w-4 text-ink-secondary shrink-0" />
                    <span className="font-normal truncate">{t.toUserName}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-bold text-ink-primary">{formatVND(t.amount)}</span>
                    {pending ? (
                      <span className="text-xs font-medium text-warning inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        Chờ xác nhận ({formatVND(pending.amount)})
                      </span>
                    ) : (
                      canWrite && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            onSelectPayingTransfer
                              ? onSelectPayingTransfer(t)
                              : onCreateSettlement(t)
                          }
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-white disabled:opacity-60 cursor-pointer"
                        >
                          Thanh toán
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}

            {/* Khoản phía người nhận: hiện sẵn, nút Xác nhận chỉ bật khi người trả đã nhấn Thanh toán */}
            {myReceivableTransfers.map((t) => {
              const pending = myPendingConfirmations.find((s) => s.fromMemberId === t.fromUserId);
              const isPartial = !!pending && pending.amount < t.amount;

              return (
                <div
                  key={`recv-${t.fromUserId}-${t.toUserId}`}
                  className="p-3.5 rounded-xl border border-border-default flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2 min-w-0 text-xs sm:text-sm text-ink-primary">
                    <span className="font-bold truncate">{t.toUserName}</span>
                    <ArrowLeft className="h-4 w-4 text-ink-secondary shrink-0" />
                    <span className="font-normal truncate">{t.fromUserName}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold text-ink-primary">{formatVND(t.amount)}</span>
                    {pending ? (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            if (isPartial) {
                              setPartialConfirmTarget({ settlement: pending, owedAmount: t.amount });
                            } else {
                              setConfirmActionTarget({
                                mode: 'confirm',
                                settlementId: pending.id,
                                fromName: pending.fromMemberName || t.fromUserName,
                                amount: pending.amount,
                              });
                            }
                          }}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-white disabled:opacity-60 cursor-pointer"
                        >
                          Xác nhận
                        </button>
                        {!isPartial && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              setConfirmActionTarget({
                                mode: 'reject',
                                settlementId: pending.id,
                                fromName: pending.fromMemberName || t.fromUserName,
                                amount: pending.amount,
                              })
                            }
                            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-error bg-error-bg hover:bg-error/15 border border-error/25 disabled:opacity-60 cursor-pointer"
                          >
                            Từ chối
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled
                        title="Chờ người trả nhấn Thanh toán"
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-surface text-ink-muted cursor-not-allowed"
                      >
                        Xác nhận
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Trường hợp dự phòng nếu có settlement PENDING không khớp suggestion */}
            {orphanPendingConfirmations.map((s) => (
              <div
                key={`confirm-${s.id}`}
                className="p-3.5 rounded-xl border border-border-default flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2 min-w-0 text-xs sm:text-sm text-ink-primary">
                  <span className="font-bold truncate">{s.toMemberName}</span>
                  <ArrowLeft className="h-4 w-4 text-ink-secondary shrink-0" />
                  <span className="font-normal truncate">{s.fromMemberName}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-bold text-ink-primary">{formatVND(s.amount)}</span>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      setConfirmActionTarget({
                        mode: 'confirm',
                        settlementId: s.id,
                        fromName: s.fromMemberName,
                        amount: s.amount,
                      })
                    }
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-white disabled:opacity-60 cursor-pointer"
                  >
                    Xác nhận
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      setConfirmActionTarget({
                        mode: 'reject',
                        settlementId: s.id,
                        fromName: s.fromMemberName,
                        amount: s.amount,
                      })
                    }
                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-error bg-error-bg hover:bg-error/15 border border-error/25 disabled:opacity-60 cursor-pointer"
                  >
                    Từ chối
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Nút Lịch sử giao dịch ở góc dưới bên phải */}
      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={() => onOpenHistory?.()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border-default bg-card hover:bg-surface text-xs sm:text-sm font-bold text-ink-secondary transition-colors cursor-pointer"
        >
          <History className="h-4 w-4 text-ink-secondary" />
          <span>Lịch sử giao dịch</span>
        </button>
      </div>

      {/* Modal Thông báo xác nhận trả 1 phần */}
      <Modal
        isOpen={!!partialConfirmTarget}
        onClose={() => setPartialConfirmTarget(null)}
        maxWidth="sm"
        className="!max-w-[400px]"
        title={
          <div className="pl-12 text-center">
            <span className="text-lg font-bold text-ink-primary">Thông báo</span>
          </div>
        }
      >
        {partialConfirmTarget && (
          <div className="space-y-5 pt-1 text-center">
            <div className="space-y-1.5">
              <p className="text-sm font-normal text-ink-primary">
                <span className="font-bold">{partialConfirmTarget.settlement.fromMemberName}</span>{' '}
                đã trả{' '}
                <span className="font-bold">
                  {formatVND(partialConfirmTarget.settlement.amount)}
                </span>
              </p>
              <p className="text-xs text-ink-secondary">
                Số tiền còn nợ sau khi xác nhận:{' '}
                {formatVND(
                  Math.max(
                    0,
                    partialConfirmTarget.owedAmount - partialConfirmTarget.settlement.amount
                  )
                )}
              </p>
            </div>
            <div className="flex items-center justify-center gap-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isBusy}
                onClick={() => {
                  const id = partialConfirmTarget.settlement.id;
                  setPartialConfirmTarget(null);
                  onRejectSettlement(id);
                }}
                className="rounded-xl px-4 py-2 font-bold text-error hover:bg-error-bg"
              >
                Từ chối
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isBusy}
                onClick={() => {
                  const id = partialConfirmTarget.settlement.id;
                  setPartialConfirmTarget(null);
                  onConfirmSettlement(id);
                }}
                className="rounded-xl px-5 py-2 font-bold bg-primary hover:bg-primary-hover text-white"
              >
                Xác nhận
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Xác nhận hoặc Từ chối phiếu thanh toán toàn phần */}
      <Modal
        isOpen={Boolean(confirmActionTarget)}
        onClose={() => {
          if (!isBusy) setConfirmActionTarget(null);
        }}
        maxWidth="sm"
        title={
          confirmActionTarget?.mode === 'reject'
            ? 'Từ chối phiếu thanh toán?'
            : 'Xác nhận đã nhận tiền?'
        }
        description={
          confirmActionTarget
            ? confirmActionTarget.mode === 'reject'
              ? `Bạn xác nhận từ chối phiếu thanh toán ${formatVND(confirmActionTarget.amount)} từ ${confirmActionTarget.fromName}?`
              : `Bạn xác nhận đã nhận đủ ${formatVND(confirmActionTarget.amount)} từ ${confirmActionTarget.fromName}?`
            : undefined
        }
      >
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isBusy}
            onClick={() => setConfirmActionTarget(null)}
          >
            Hủy
          </Button>
          <Button
            type="button"
            variant={confirmActionTarget?.mode === 'reject' ? 'danger' : 'primary'}
            size="sm"
            isLoading={isBusy}
            onClick={() => {
              if (!confirmActionTarget) return;
              const { mode, settlementId } = confirmActionTarget;
              setConfirmActionTarget(null);
              if (mode === 'reject') {
                onRejectSettlement(settlementId);
              } else {
                onConfirmSettlement(settlementId);
              }
            }}
          >
            {confirmActionTarget?.mode === 'reject' ? 'Từ chối' : 'Xác nhận'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function PaymentOptionView({
  transfer,
  isBusy,
  onSubmit,
}: {
  transfer: SuggestedTransfer;
  isBusy: boolean;
  onSubmit: (amount: number) => void;
}) {
  const [mode, setMode] = useState<'FULL' | 'PARTIAL'>('FULL');
  const [customInput, setCustomInput] = useState('');

  const customAmount = parseVndInput(customInput);
  const isCustomInvalid =
    mode === 'PARTIAL' && (customAmount <= 0 || customAmount > transfer.amount);
  const chosenAmount = mode === 'FULL' ? transfer.amount : customAmount;

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    setCustomInput(raw ? new Intl.NumberFormat('vi-VN').format(parseInt(raw, 10)) : '');
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (chosenAmount <= 0 || chosenAmount > transfer.amount) return;
        onSubmit(chosenAmount);
      }}
      className="space-y-5 py-2"
    >
      <div className="space-y-3 max-w-[340px] mx-auto">
        <label className="flex items-center gap-3 cursor-pointer text-sm text-ink-primary">
          <input
            type="radio"
            name="paymentMode"
            checked={mode === 'FULL'}
            onChange={() => setMode('FULL')}
            className="h-4 w-4 accent-primary cursor-pointer"
          />
          <span>
            Bạn đã trả <span className="font-bold">{transfer.toUserName}</span>{' '}
            <span className="font-bold">{formatVND(transfer.amount)}</span>
          </span>
        </label>

        <div className="space-y-2">
          <label className="flex items-center gap-3 cursor-pointer text-sm text-ink-primary">
            <input
              type="radio"
              name="paymentMode"
              checked={mode === 'PARTIAL'}
              onChange={() => setMode('PARTIAL')}
              className="h-4 w-4 accent-primary cursor-pointer"
            />
            <span>Nhập số tiền tùy chỉnh...</span>
          </label>

          {mode === 'PARTIAL' && (
            <div className="pl-7 space-y-1">
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border-default bg-card focus-within:border-ink-secondary">
                <span className="text-sm font-bold text-ink-primary">₫</span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoFocus
                  value={customInput}
                  onChange={handleCustomChange}
                  placeholder={`Tối đa ${formatVND(transfer.amount)}`}
                  className="w-full text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none"
                />
              </div>
              {customInput.length > 0 && isCustomInvalid && (
                <p className="text-xs font-medium text-error">
                  Số tiền phải từ 1đ đến {formatVND(transfer.amount)}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-center pt-1">
        <button
          type="submit"
          disabled={isBusy || chosenAmount <= 0 || chosenAmount > transfer.amount}
          className="px-6 py-2.5 rounded-full text-sm font-bold bg-primary hover:bg-primary-hover text-white disabled:opacity-50 cursor-pointer shadow-sm"
        >
          {isBusy ? 'Đang xử lý...' : 'Xác nhận'}
        </button>
      </div>
    </form>
  );
}
