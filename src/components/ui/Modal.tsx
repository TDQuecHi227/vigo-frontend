import { useEffect, useRef, type ReactNode } from 'react';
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
    sm: 'max-w-sm',
    md: 'max-w-[480px]',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      onCloseRef.current();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onClick={handleBackdropClick}
      onCancel={(event) => {
        event.preventDefault();
        onCloseRef.current();
      }}
      className={cn(
        'auth-dialog relative m-auto w-[calc(100%-2rem)] rounded-3xl bg-white text-slate-900 border border-slate-200/80 shadow-2xl backdrop:bg-slate-900/65 backdrop:backdrop-blur-xs',
        maxWidthStyles[maxWidth],
        title ? 'p-6 sm:p-8' : 'p-0',
        className
      )}
    >
      {showCloseButton && (
        <button
          type="button"
          autoFocus={!title}
          onClick={onClose}
          aria-label="Đóng cửa sổ"
          className="auth-close absolute right-3.5 top-3.5 z-10 grid size-10 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-link"
        >
          <X size={19} aria-hidden="true" />
        </button>
      )}

      {(title || description) && (
        <div className="mb-6 space-y-1.5 text-left">
          {title && (
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              {title}
            </h3>
          )}
          {description && (
            <p className="text-sm text-slate-500">{description}</p>
          )}
        </div>
      )}

      {children}
    </dialog>
  );
}
