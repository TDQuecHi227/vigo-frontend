import { useEffect, useMemo, useRef, useState } from 'react';

function buildHalfHourSlots(allow24: boolean): string[] {
  const slots: string[] = [];
  for (let h = 0; h < 24; h += 1) {
    const hh = String(h).padStart(2, '0');
    slots.push(`${hh}:00`, `${hh}:30`);
  }
  if (allow24) {
    slots.push('24:00');
  }
  return slots;
}

export interface TimeSelectPopoverProps {
  startTime: string;
  endTime: string;
  onChangeStart: (nextStart: string) => void;
  onChangeEnd: (nextEnd: string) => void;
  mode?: 'inline' | 'popover';
  allow24End?: boolean;
  defaultScrollTime?: string;
  forceShowStartError?: boolean;
  onClear?: () => void;
}

export function TimeSelectPopover({
  startTime,
  endTime,
  onChangeStart,
  onChangeEnd,
  mode = 'inline',
  allow24End = false,
  defaultScrollTime = '12:00',
  forceShowStartError = false,
  onClear,
}: TimeSelectPopoverProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const [activeField, setActiveField] = useState<'start' | 'end'>('start');
  const [isPopoverOpen, setIsPopoverOpen] = useState(mode === 'inline');

  const isListVisible = mode === 'inline' || isPopoverOpen;
  const showStartWarning = !startTime && (Boolean(endTime) || forceShowStartError);

  const slots = useMemo(
    () => buildHalfHourSlots(allow24End && activeField === 'end'),
    [allow24End, activeField]
  );

  const activeValue = activeField === 'start' ? startTime : endTime;

  useEffect(() => {
    if (mode !== 'popover' || !isPopoverOpen) return;
    const handleMouseDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsPopoverOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mode, isPopoverOpen]);

  useEffect(() => {
    if (!isListVisible) return;
    const frame = requestAnimationFrame(() => {
      const listEl = listRef.current;
      if (!listEl) return;

      const selectedEl = listEl.querySelector<HTMLElement>('[data-selected="true"]');
      if (selectedEl) {
        selectedEl.scrollIntoView({ block: 'center' });
        return;
      }

      const anchorTime =
        activeField === 'end' && startTime ? startTime : defaultScrollTime;
      const anchorEl = listEl.querySelector<HTMLElement>(
        `[data-slot="${anchorTime}"]`
      );
      if (anchorEl) {
        listEl.scrollTop = Math.max(0, anchorEl.offsetTop - 8);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [isListVisible, activeField, activeValue, startTime, defaultScrollTime]);

  const handleFocusField = (field: 'start' | 'end') => {
    setActiveField(field);
    if (mode === 'popover') {
      setIsPopoverOpen(true);
    }
  };

  const handleSelectSlot = (slot: string) => {
    if (activeField === 'start') {
      onChangeStart(slot);
      setActiveField('end');
    } else {
      onChangeEnd(slot);
      if (mode === 'popover' && startTime) {
        setIsPopoverOpen(false);
      }
    }
  };

  const handleClearValues = () => {
    onChangeStart('');
    onChangeEnd('');
    setActiveField('start');
    onClear?.();
  };

  const renderTimeBox = (field: 'start' | 'end', label: string, value: string) => {
    const isActive = isListVisible && activeField === field;
    const showFloatingLabel = Boolean(value) || isActive;

    return (
      <button
        type="button"
        onClick={() => handleFocusField(field)}
        aria-pressed={isActive}
        className={`flex-1 min-w-0 min-h-[52px] rounded-xl bg-[#F1F3F5] px-3.5 py-2 flex flex-col justify-center text-left transition-all cursor-pointer focus:outline-none ${
          isActive
            ? 'ring-2 ring-[#BDC8F8] bg-[#F1F3F5]'
            : 'hover:bg-slate-200/70'
        }`}
      >
        {showFloatingLabel ? (
          <>
            <span className="block text-[11px] font-bold text-slate-800 leading-tight">
              {label}
            </span>
            <span className="mt-0.5 block text-sm text-slate-700 tabular-nums leading-snug min-h-[20px]">
              {value}
            </span>
          </>
        ) : (
          <span className="block text-sm text-slate-500 leading-snug">
            {label}
          </span>
        )}
      </button>
    );
  };

  const slotListElement = (
    <div
      ref={listRef}
      role="listbox"
      aria-label={activeField === 'start' ? 'Danh sách giờ bắt đầu' : 'Danh sách giờ kết thúc'}
      className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xs"
    >
      {slots.map((slot) => {
        const isSelected = activeValue === slot;
        return (
          <button
            key={slot}
            type="button"
            role="option"
            aria-selected={isSelected}
            data-slot={slot}
            data-selected={isSelected}
            onClick={() => handleSelectSlot(slot)}
            className={`w-full px-4 py-2 text-left text-sm tabular-nums transition-colors cursor-pointer ${
              isSelected
                ? 'bg-[#6C6F75] font-semibold text-white'
                : 'text-slate-800 hover:bg-slate-100'
            }`}
          >
            {slot}
          </button>
        );
      })}
    </div>
  );

  return (
    <div ref={containerRef} className="relative space-y-3">
      <div className="flex items-center gap-2">
        {renderTimeBox('start', 'Giờ bắt đầu', startTime)}
        <span className="text-slate-400 font-medium select-none shrink-0" aria-hidden="true">
          –
        </span>
        {renderTimeBox('end', 'Giờ kết thúc', endTime)}
      </div>

      {mode === 'inline' ? (
        <>
          {slotListElement}
          {showStartWarning && (
            <p
              role="alert"
              className="text-center text-[13px] font-medium text-[#D9363E] leading-snug"
            >
              Vui lòng chọn giờ bắt đầu
            </p>
          )}
        </>
      ) : (
        <>
          {isPopoverOpen && (
            <div
              onMouseDown={(e) => e.preventDefault()}
              className="absolute inset-x-0 top-full mt-1.5 z-50 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xl space-y-2"
            >
              {slotListElement}
              {showStartWarning && (
                <p
                  role="alert"
                  className="text-center text-[13px] font-medium text-[#D9363E] leading-snug pt-0.5"
                >
                  Vui lòng chọn giờ bắt đầu
                </p>
              )}
              {(startTime || endTime) && (
                <div className="flex justify-end pt-0.5">
                  <button
                    type="button"
                    onClick={handleClearValues}
                    className="rounded-full bg-[#ECEEF1] hover:bg-slate-200 px-3.5 py-1 text-xs font-bold text-slate-600 transition-colors cursor-pointer"
                  >
                    Xóa giờ
                  </button>
                </div>
              )}
            </div>
          )}
          {!isPopoverOpen && showStartWarning && (
            <p
              role="alert"
              className="text-center text-[13px] font-medium text-[#D9363E] leading-snug"
            >
              Vui lòng chọn giờ bắt đầu
            </p>
          )}
        </>
      )}
    </div>
  );
}
