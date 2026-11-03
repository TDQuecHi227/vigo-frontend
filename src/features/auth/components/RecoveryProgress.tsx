import { cn } from '@/utils/cn';

export function RecoveryProgress({ step }: { step: 1 | 2 | 3 }) {
  return (
    <div className="mb-6">
      <p className="mb-2 text-center text-[10px] font-bold uppercase tracking-[0.16em] text-text-secondary">Khôi phục tài khoản · Bước {step} / 3</p>
      <div className="flex gap-2" role="progressbar" aria-label="Tiến trình khôi phục tài khoản" aria-valuemin={0} aria-valuemax={3} aria-valuenow={step}>
        {[1, 2, 3].map((value) => <span key={value} className={cn('h-1 flex-1 rounded-full bg-border-subtle', value <= step && 'bg-brand-primary')} />)}
      </div>
    </div>
  );
}
