import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface ModalProps {
  children: ReactNode;
  onClose: () => void;
  isOpen?: boolean;
  title?: ReactNode;
  description?: ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl';
  showCloseButton?: boolean;
  labelledBy?: string;
  describedBy?: string;
  className?: string;
}

export function Modal({
  children,
  onClose,
  isOpen = true,
  title,
  description,
  maxWidth = 'md',
  showCloseButton = true,
  labelledBy,
  describedBy,
  className,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  const autoTitleId = useId();
  const autoDescId = useId();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    if (!dialog.open && typeof dialog.showModal === 'function') {
      dialog.showModal();
      if (!dialog.querySelector('[autofocus]')) {
        dialog.focus();
      }
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const maxWidthStyles = {
    sm: 'sm:max-w-sm',
    md: 'sm:max-w-[480px]',
    lg: 'sm:max-w-2xl',
    xl: 'sm:max-w-4xl',
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      onCloseRef.current();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      aria-labelledby={labelledBy ?? (title ? autoTitleId : undefined)}
      aria-describedby={describedBy ?? (description ? autoDescId : undefined)}
      onClick={handleBackdropClick}
      onCancel={(event) => {
        event.preventDefault();
        onCloseRef.current();
      }}
      className={cn(
        'auth-dialog relative m-0 mt-auto w-full max-w-none max-h-[90dvh] rounded-t-3xl rounded-b-none sm:m-auto sm:w-[calc(100%-2rem)] sm:max-h-[calc(100dvh-2rem)] sm:rounded-3xl bg-white text-slate-900 border border-slate-200/80 shadow-2xl backdrop:bg-slate-900/65 backdrop:backdrop-blur-xs focus:outline-none',
        maxWidthStyles[maxWidth],
        title ? 'p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-8' : 'p-0',
        className
      )}
    >
      {showCloseButton && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng cửa sổ"
          className="auth-close absolute right-3.5 top-3.5 z-10 grid size-11 place-items-center rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5E62]"
        >
          <X size={19} aria-hidden="true" />
        </button>
      )}

      {(title || description) && (
        <div className={cn('mb-6 space-y-1.5 text-left', showCloseButton && 'pr-12')}>
          {title && (
            <h2
              id={labelledBy ? undefined : autoTitleId}
              className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900"
            >
              {title}
            </h2>
          )}
          {description && (
            <p id={describedBy ? undefined : autoDescId} className="text-sm text-slate-500">
              {description}
            </p>
          )}
        </div>
      )}

      {children}
    </dialog>
  );
}
