import { Check, Circle } from 'lucide-react';
import { cn } from '@/utils/cn';

export function PasswordStrength({ password }: { password: string }) {
  const requirements = [
    { label: 'Ít nhất 8 ký tự', passed: password.length >= 8 },
    { label: 'Có chữ hoa và chữ thường', passed: /[A-Z]/.test(password) && /[a-z]/.test(password) },
    { label: 'Có số hoặc ký tự đặc biệt', passed: /[\d\W_]/.test(password) },
  ];
  const hasMinLength = requirements[0].passed;
  const passedCount = requirements.filter(({ passed }) => passed).length;
  const score = hasMinLength ? passedCount : password.length > 0 ? 1 : 0;
  const strengthLabel = !hasMinLength
    ? 'Chưa đủ dài'
    : ['Chưa đủ dài', 'Cơ bản', 'Khá tốt', 'Mạnh'][passedCount];
  return (
    <div role="region" className="space-y-2" aria-label="Gợi ý tăng độ an toàn mật khẩu">
      <div className="flex gap-1.5" aria-hidden="true">{[1, 2, 3].map((level) => <span key={level} className={cn('h-1 flex-1 rounded-full bg-border-subtle', level <= score && (score === 3 ? 'bg-status-success' : 'bg-brand-cta'))} />)}</div>
      <p aria-live="polite" className="text-[11px] text-text-secondary">Gợi ý mật khẩu an toàn{password && <> · <span className="font-semibold">{strengthLabel}</span></>}</p>
      <ul className="space-y-1">{requirements.map(({ label, passed }) => {
        const Icon = passed ? Check : Circle;
        return <li key={label} className={cn('flex items-center gap-1.5 text-[11px] text-text-secondary', passed && 'text-brand-primary-dark')}><Icon size={12} aria-hidden="true" /><span className="sr-only">{passed ? 'Đã đạt: ' : 'Chưa đạt: '}</span>{label}</li>;
      })}</ul>
    </div>
  );
}
