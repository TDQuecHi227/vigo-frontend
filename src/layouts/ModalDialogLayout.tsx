import { useId, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Modal } from '@/components/ui/Modal';
import { BrandLogo } from '@/components/ui/BrandLogo';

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
      <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-7 sm:px-8 sm:pb-6">
        <div className="mb-5 flex justify-center">
          <BrandLogo className="min-h-[44px]" />
        </div>
        {beforeHeading}
        <div className="mb-5 text-center">
          <h1 id={`${id}-title`} className="text-2xl font-bold leading-8 tracking-tight">{title}</h1>
          <div id={`${id}-description`} className="mt-2 text-[13px] leading-5 text-text-secondary">{description}</div>
        </div>
        {children}
      </div>
    </Modal>
  );
}
