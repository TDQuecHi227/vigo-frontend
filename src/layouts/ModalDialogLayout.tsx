import { useId, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { BrandLogo } from '@/components/ui/BrandLogo';

interface ModalDialogLayoutProps {
  title: string;
  description: ReactNode;
  children: ReactNode;
  beforeHeading?: ReactNode;
}

export function ModalDialogLayout({ title, description, children, beforeHeading }: ModalDialogLayoutProps) {
  const id = useId();
  const navigate = useNavigate();
  return (
    <Modal labelledBy={`${id}-title`} describedBy={`${id}-description`} onClose={() => navigate('/')}>
      <div className="px-5 pb-6 pt-8 sm:px-8 sm:pb-7">
        <div className="mb-6 flex justify-center"><BrandLogo /></div>
        {beforeHeading}
        <div className="mb-6 text-center">
          <h1 id={`${id}-title`} className="text-2xl font-bold leading-8 tracking-tight">{title}</h1>
          <div id={`${id}-description`} className="mt-2 text-[13px] leading-5 text-text-secondary">{description}</div>
        </div>
        {children}
        <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-text-secondary">
          <ShieldCheck size={13} className="text-brand-primary-dark" aria-hidden="true" />
          Cùng nhau lên kế hoạch. An tâm mỗi hành trình.
        </div>
      </div>
    </Modal>
  );
}
