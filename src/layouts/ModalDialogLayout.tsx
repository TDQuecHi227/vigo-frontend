import { useId, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Modal } from '@/components/ui/Modal';
import { AquaLogo } from '@/components/ui/AquaLogo';

interface ModalDialogLayoutProps {
  title: string;
  description: ReactNode;
  children: ReactNode;
  beforeHeading?: ReactNode;
  dialogClassName?: string;
}

export function ModalDialogLayout({ title, description, children, beforeHeading, dialogClassName }: ModalDialogLayoutProps) {
  const id = useId();
  const location = useLocation();
  const navigate = useNavigate();
  const rawReturnTo = (location.state as { returnTo?: string } | null)?.returnTo;
  const closeTarget =
    rawReturnTo && rawReturnTo.startsWith('/') && !rawReturnTo.startsWith('//') ? rawReturnTo : '/';
  return (
    <Modal labelledBy={`${id}-title`} describedBy={`${id}-description`} className={dialogClassName} onClose={() => navigate(closeTarget)}>
      <div className="px-5 pb-5 pt-7 sm:px-8 sm:pb-6">
        <div className="mb-5 flex justify-center">
          <Link
            to="/"
            aria-label="ViGo — Trang chủ"
            className="inline-flex min-h-[44px] items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marketing-accent focus-visible:ring-offset-2"
          >
            <AquaLogo className="h-8 sm:h-9 aspect-[779/248] transition-transform hover:scale-105" />
          </Link>
        </div>
        {beforeHeading}
        <div className="mb-5 text-center">
          <h1 id={`${id}-title`} className="text-2xl font-bold leading-8 tracking-tight">{title}</h1>
          <div id={`${id}-description`} className="mt-2 text-[13px] leading-5 text-text-secondary">{description}</div>
        </div>
        {children}
        <p className="mt-3 text-center text-xs text-text-secondary">
          Cùng nhau lên kế hoạch. An tâm mỗi hành trình.
        </p>
      </div>
    </Modal>
  );
}
