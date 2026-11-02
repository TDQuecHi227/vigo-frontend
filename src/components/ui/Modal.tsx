import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/utils/cn';

interface ModalProps {
  children: ReactNode;
  labelledBy: string;
  describedBy?: string;
  onClose: () => void;
  className?: string;
}

export function Modal({ children, labelledBy, describedBy, onClose, className }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog?.showModal();
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onCancel={(event) => { event.preventDefault(); onCloseRef.current(); }}
      className={cn('auth-dialog relative m-auto w-[calc(100%-2rem)] max-w-[440px] rounded-3xl bg-surface-card p-0 text-text-primary', className)}
    >
      <button type="button" autoFocus onClick={onClose} aria-label="Đóng cửa sổ" className="auth-close absolute right-3 top-3 z-10 grid size-11 place-items-center rounded-full text-text-secondary hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-link">
        <X size={19} aria-hidden="true" />
      </button>
      {children}
    </dialog>
  );
}
