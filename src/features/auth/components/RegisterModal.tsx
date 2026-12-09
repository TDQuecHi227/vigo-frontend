import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Check, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ModalDialogLayout } from '@/layouts/ModalDialogLayout';
import { env } from '@/config/env';
import { sampleDestinations } from '@/features/marketing/data/landingMockData';
import { registerSchema, type RegisterValues } from '../schemas/auth.schemas';
import { useRegister } from '../hooks/useAuth';
import { getAuthError } from '../api/authApi';
import { FormMessage } from './FormMessage';
import { PasswordStrength } from './PasswordStrength';
import { SocialLoginButtons } from './SocialLoginButtons';
import { useGoogleAuth } from '../hooks/useGoogleAuth';

export function RegisterModal() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const templateId = searchParams.get('template');
  const selectedSample = templateId ? sampleDestinations.find((d) => d.id === templateId) : undefined;
  const loginTo = templateId ? `/login?template=${encodeURIComponent(templateId)}` : '/login';
  const { register, control, handleSubmit, formState: { errors }, getValues } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema), mode: 'onTouched', defaultValues: { acceptTerms: false, password: '' } });
  const password = useWatch({ control, name: 'password', defaultValue: '' });
  const registration = useRegister();
  const google = useGoogleAuth();
  const isPending = registration.isPending || google.isPending;
  if (registration.isSuccess) return (
    <ModalDialogLayout dialogClassName="no-scrollbar" title={env.ENABLE_MOCK ? 'Bạn đã hoàn tất bản xem trước' : 'Chỉ còn một bước nữa!'} description={env.ENABLE_MOCK ? 'Thông tin hợp lệ. Chưa có tài khoản thật nào được tạo.' : 'Xác minh email để bắt đầu hành trình cùng ViGo.'}>
      <div className="mb-5 grid place-items-center"><span className="grid size-16 place-items-center rounded-full bg-status-success-bg text-status-success"><Check size={30} /></span></div>
      <FormMessage info>{env.ENABLE_MOCK ? 'Bạn có thể quay lại đăng nhập để tiếp tục khám phá giao diện.' : `Hướng dẫn xác minh đã được gửi tới ${getValues('email').trim()}. Hãy kiểm tra cả thư mục thư rác.`}</FormMessage>
      <Link to={loginTo} state={location.state} className="auth-submit-link mt-5">Quay lại đăng nhập</Link>
    </ModalDialogLayout>
  );
  return (
    <ModalDialogLayout dialogClassName="no-scrollbar" title="Hành trình bắt đầu từ đây" description="Tạo tài khoản để cùng bạn bè lên kế hoạch chuyến đi.">
      {selectedSample && (
        <div className="mb-4 rounded-xl border border-[#B4E3E5] bg-[#F0F9FA] px-3.5 py-2.5 text-center text-xs text-[#1F5E62]">
          Đang tham khảo mẫu <span className="font-bold">{selectedSample.name}</span> ({selectedSample.tagline})
        </div>
      )}
      <SocialLoginButtons
        mode="register"
        isGoogleLoading={google.isPending}
        disabled={registration.isPending}
        onGoogleClick={() => {
          void google.start();
        }}
        googleNote={(
          <p className="text-center text-[11px] leading-4 text-text-secondary">
            Bằng việc tiếp tục, bạn đồng ý với{' '}
            <Link to="/terms" target="_blank" rel="noopener noreferrer" className="auth-link">
              Điều khoản
            </Link>{' '}
            &amp;{' '}
            <Link to="/privacy" target="_blank" rel="noopener noreferrer" className="auth-link">
              Bảo mật
            </Link>{' '}
            của ViGo.
          </p>
        )}
      />
      {google.error && <div className="mb-4"><FormMessage>{google.error}</FormMessage></div>}
      {google.isPending && <p role="status" className="mb-4 text-center text-xs text-text-secondary">Chọn tài khoản Google. ViGo sẽ tạo tài khoản nếu bạn chưa có.</p>}
      <form noValidate onSubmit={handleSubmit((values) => registration.mutate(values))} className="space-y-5">
        <fieldset disabled={isPending} className="min-w-0 space-y-3.5">
          <Input label="Họ và tên" placeholder="Nguyễn Minh Anh" autoComplete="name" leadingIcon={<UserRound size={18} />} error={errors.displayName?.message} {...register('displayName')} />
          <Input label="Email" placeholder="ban@example.com" type="email" autoComplete="email" leadingIcon={<Mail size={18} />} error={errors.email?.message} {...register('email')} />
          <Input label="Mật khẩu" placeholder="Tạo mật khẩu của bạn" isPassword autoComplete="new-password" leadingIcon={<LockKeyhole size={18} />} error={errors.password?.message} {...register('password')} />
          {password.length > 0 && <PasswordStrength password={password} />}
          <Input label="Nhập lại mật khẩu" placeholder="Nhập lại mật khẩu" isPassword autoComplete="new-password" leadingIcon={<LockKeyhole size={18} />} error={errors.confirmPassword?.message} {...register('confirmPassword')} />
          <div>
            <label className="flex min-h-11 cursor-pointer items-start gap-2.5 text-xs leading-5 text-text-secondary">
              <input type="checkbox" className="mt-1 size-4 shrink-0 accent-brand-link" aria-invalid={!!errors.acceptTerms} aria-describedby={errors.acceptTerms ? 'terms-error' : undefined} {...register('acceptTerms')} />
              <span>
                Tôi đồng ý với{' '}
                <Link
                  to="/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="auth-link"
                >
                  Điều khoản dịch vụ
                </Link>{' '}
                và{' '}
                <Link
                  to="/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="auth-link"
                >
                  Chính sách bảo mật
                </Link>{' '}
                của ViGo.
              </span>
            </label>
            {errors.acceptTerms && <p id="terms-error" className="text-xs text-status-danger">{errors.acceptTerms.message}</p>}
          </div>
        </fieldset>
        {registration.isError && <FormMessage>{getAuthError(registration.error)}</FormMessage>}
        <Button type="submit" variant="auth" className="w-full" isLoading={registration.isPending} disabled={google.isPending}>Đăng ký</Button>
      </form>
      <p className="mt-3 text-center text-xs text-text-secondary">Đã có tài khoản? <Link className="auth-link inline-flex min-h-11 items-center" to={loginTo} state={location.state}>Đăng nhập</Link></p>
    </ModalDialogLayout>
  );
}
