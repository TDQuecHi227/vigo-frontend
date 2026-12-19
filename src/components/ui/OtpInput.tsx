import { useEffect, useId, useRef } from 'react';
import { cn } from '@/utils/cn';

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}

export function OtpInput({ value, onChange, error, disabled }: OtpInputProps) {
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const id = useId();
  const digits = Array.from({ length: 6 }, (_, index) => value[index]?.trim() || '');
  useEffect(() => { if (error) inputs.current[0]?.focus(); }, [error]);

  function clearDigit(index: number) {
    const next = value.padEnd(6, ' ').split('');
    next[index] = ' ';
    onChange(next.join('').trimEnd());
  }

  function insert(text: string, index: number) {
    const incoming = text.replace(/\D/g, '').slice(0, 6 - index);
    if (!incoming) return;
    const next = value.padEnd(6, ' ').split('');
    next.splice(index, incoming.length, ...incoming);
    onChange(next.join('').trimEnd());
    inputs.current[Math.min(index + incoming.length, 5)]?.focus();
  }

  return (
    <fieldset disabled={disabled} className="min-w-0" aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="mb-2 text-[13px] font-semibold">Mã xác nhận</legend>
      <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(element) => { inputs.current[index] = element; }}
            aria-label={`Chữ số ${index + 1} của mã xác nhận`}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-error` : undefined}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            value={digit}
            className={cn('h-12 w-full min-w-0 rounded-xl border border-border-input bg-white text-center text-xl font-bold text-ink caret-link-blue focus:bg-white focus:outline-none focus:ring-2 focus:ring-link-blue disabled:opacity-60', error && 'border-status-danger')}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => {
              if (event.target.value === '') clearDigit(index);
              else insert(event.target.value, index);
            }}
            onPaste={(event) => { event.preventDefault(); insert(event.clipboardData.getData('text'), index); }}
            onKeyDown={(event) => {
              if (event.key === 'Backspace') {
                event.preventDefault();
                const target = digit ? index : Math.max(0, index - 1);
                clearDigit(target);
                inputs.current[target]?.focus();
              }
              if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault();
                const target = index + (event.key === 'ArrowLeft' ? -1 : 1);
                inputs.current[Math.max(0, Math.min(5, target))]?.focus();
              }
            }}
          />
        ))}
      </div>
      {error && <p role="alert" id={`${id}-error`} className="mt-1.5 text-xs text-status-danger">{error}</p>}
    </fieldset>
  );
}
