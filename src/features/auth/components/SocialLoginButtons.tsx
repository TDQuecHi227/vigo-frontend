import { Loader2 } from 'lucide-react';

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
      <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.24c1.89-1.74 2.98-4.3 2.98-7.36Z" />
      <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.41l-3.24-2.51c-.9.6-2.04.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.07v2.59A10 10 0 0 0 12 22Z" />
      <path fill="#FBBC05" d="M6.41 13.92a6 6 0 0 1 0-3.84V7.49H3.07a10 10 0 0 0 0 9.02l3.34-2.59Z" />
      <path fill="#EA4335" d="M12 5.96c1.47 0 2.79.5 3.82 1.5l2.86-2.86A9.61 9.61 0 0 0 12 2a10 10 0 0 0-8.93 5.49l3.34 2.59A6 6 0 0 1 12 5.96Z" />
    </svg>
  );
}

function AppleMark() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-5">
      <path d="M17.05 12.54c.03 3.03 2.66 4.04 2.69 4.05-.02.07-.42 1.44-1.39 2.85-.84 1.22-1.71 2.43-3.08 2.45-1.35.03-1.79-.8-3.34-.8-1.55 0-2.04.78-3.32.83-1.32.05-2.33-1.32-3.17-2.54-1.72-2.49-3.03-7.04-1.27-10.11a4.93 4.93 0 0 1 4.16-2.53c1.3-.03 2.52.88 3.31.88.8 0 2.29-1.09 3.86-.93.66.03 2.49.27 3.66 1.99-.1.06-2.18 1.27-2.16 3.86ZM14.51 5.04c.7-.85 1.17-2.03 1.04-3.21-1.01.04-2.24.68-2.96 1.52-.65.75-1.22 1.95-1.07 3.1 1.13.09 2.28-.57 2.99-1.41Z" />
    </svg>
  );
}

interface SocialLoginButtonsProps {
  onGoogleClick: () => void;
  isGoogleLoading: boolean;
  disabled?: boolean;
  mode?: 'login' | 'register';
}

export function SocialLoginButtons({ onGoogleClick, isGoogleLoading, disabled, mode = 'login' }: SocialLoginButtonsProps) {
  const providers = [
    { name: 'Facebook', icon: <span aria-hidden="true" className="grid size-5 place-items-center rounded-full bg-[#1877F2] pt-0.5 font-[Arial] text-xl font-bold text-white">f</span> },
    { name: 'Apple', icon: <AppleMark /> },
  ];
  return (
    <div>
      <div className="space-y-2.5" aria-label="Các phương thức đăng nhập mạng xã hội">
        <button type="button" onClick={onGoogleClick} disabled={disabled || isGoogleLoading} aria-busy={isGoogleLoading || undefined} className="relative flex h-[52px] w-full items-center justify-center gap-2 rounded-full border border-border-subtle bg-white px-10 text-xs font-semibold text-text-body transition-colors hover:bg-canvas-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-link focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 sm:text-sm">
          <span className="absolute left-5">{isGoogleLoading ? <Loader2 size={20} className="animate-spin" aria-hidden="true" /> : <GoogleMark />}</span>
          {isGoogleLoading ? 'Đang kết nối với Google…' : 'Tiếp tục với Google'}
        </button>
        {providers.map(({ name, icon }) => (
          <button key={name} type="button" disabled className="relative flex h-[52px] w-full items-center justify-center gap-2 rounded-full border border-border-subtle bg-white px-10 text-xs font-medium text-text-body disabled:cursor-not-allowed sm:text-sm" aria-label={`Tiếp tục với ${name} — sắp có`}>
            <span className="absolute left-5">{icon}</span>
            Tiếp tục với {name}
            <span className="absolute right-3 rounded-full bg-surface-muted px-2 py-1 text-[9px] font-semibold text-text-secondary">Sắp có</span>
          </button>
        ))}
      </div>
      <div className="my-5 flex items-center gap-3 text-[11px] text-text-secondary"><span className="h-px flex-1 bg-border-subtle" />{mode === 'register' ? 'hoặc đăng ký bằng email' : 'hoặc đăng nhập bằng email'}<span className="h-px flex-1 bg-border-subtle" /></div>
    </div>
  );
}

