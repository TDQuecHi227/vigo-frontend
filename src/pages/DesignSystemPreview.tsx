import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { toast } from 'sonner';
import { Compass, Mail, Lock, CheckCircle2, Sparkles, MapPin, ArrowRight } from 'lucide-react';

export default function DesignSystemPreview() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleTestToast = () => {
    toast.success('Hệ thống ViGo đã khởi tạo thành công!', {
      description: 'Giai đoạn 0 (Nền tảng kiến trúc & Design System) đã hoàn tất.',
    });
  };

  return (
    <div className="min-h-screen bg-sand text-ink py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Header section */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-aqua-mist border border-aqua-splash text-deep-teal-hover text-xs font-bold tracking-wide uppercase">
            <Compass className="h-4 w-4 text-deep-teal" />
            ViGo Aqua Splash • The Sunlit Coastal Canvas
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
            Hệ Thống Thiết Kế & Nền Tảng ViGo
          </h1>
          <p className="text-base text-coastal-slate max-w-2xl mx-auto">
            Khung kiến trúc React 19 + TypeScript + Vite + Tailwind CSS đã được cấu hình chuẩn xác theo thông số <code className="text-deep-teal bg-aqua-mist px-1.5 py-0.5 rounded font-mono text-sm">DESIGN.md</code>.
          </p>
        </div>

        {/* Design System Preview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Buttons & Actions */}
          <div className="bg-white rounded-[20px] p-6 border border-border-warm shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-border-warm pb-3">
              <h2 className="text-base font-bold text-ink flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-soft-coral" />
                Chuẩn Nút Bấm (Buttons & CTAs)
              </h2>
              <Badge variant="neutral">Aqua Splash</Badge>
            </div>

            <div className="space-y-3">
              {/* Primary CTA Full-Pill */}
              <div>
                <p className="text-xs font-semibold text-coastal-slate mb-1.5">CTA Chính (Soft Coral #EE7B5E + Deep Ink #12303A)</p>
                <Button
                  variant="cta"
                  className="w-full"
                  rightIcon={<ArrowRight className="h-5 w-5" />}
                  onClick={handleTestToast}
                >
                  Bắt đầu chuyến đi ngay
                </Button>
              </div>

              {/* Auth Submit Button */}
              <div>
                <p className="text-xs font-semibold text-coastal-slate mb-1.5">Nút Submit Xác Thực (Nền trắng, chữ xanh #1E6FD9)</p>
                <Button
                  variant="auth"
                  className="w-full"
                  onClick={() => toast.info('Đang kiểm tra giao diện Đăng nhập')}
                >
                  Đăng nhập
                </Button>
              </div>

              {/* Brand Teal & Secondary Buttons */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <Button
                  variant="primary"
                  leftIcon={<MapPin className="h-4 w-4" />}
                  onClick={() => toast('Đã chọn điểm đến')}
                >
                  Khám phá
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => toast('Đã hủy thao tác')}
                >
                  Hủy bỏ
                </Button>
              </div>
            </div>
          </div>

          {/* Card 2: Form Controls & Inputs */}
          <div className="bg-white rounded-[20px] p-6 border border-border-warm shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-border-warm pb-3">
              <h2 className="text-base font-bold text-ink flex items-center gap-2">
                <Lock className="h-4 w-4 text-deep-teal" />
                Ô Nhập Liệu (Input Controls)
              </h2>
              <Badge variant="neutral">Border ≥ 3.2:1</Badge>
            </div>

            <div className="space-y-3.5">
              <Input
                label="Địa chỉ Email"
                placeholder="nguyenvana@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leadingIcon={<Mail className="h-4 w-4" />}
                helperText="Email dùng để đăng nhập và nhận thông báo chuyến đi."
              />

              <Input
                label="Mật khẩu"
                placeholder="Nhập mật khẩu của bạn"
                isPassword
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                leadingIcon={<Lock className="h-4 w-4" />}
              />
            </div>
          </div>
        </div>

        {/* Badges & Status Section */}
        <div className="bg-white rounded-[20px] p-6 border border-border-warm shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border-warm pb-3">
            <h2 className="text-base font-bold text-ink flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-consensus-emerald" />
              Huy Hiệu Trạng Thái & Đồng Thuận (Status & Badges)
            </h2>
            <Badge variant="neutral">Tokens</Badge>
          </div>

          <div className="flex flex-wrap gap-2.5 items-center">
            <Badge variant="success" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
              Đồng thuận đạt 100%
            </Badge>
            <Badge variant="warning">
              Đang biểu quyết (3/4 phiếu)
            </Badge>
            <Badge variant="danger">
              Chưa thanh toán
            </Badge>
            <Badge variant="orange">
              Ngày 1 • 08:30 - 10:00
            </Badge>
            <Badge variant="coral">
              Đề xuất mới
            </Badge>
            <Badge variant="neutral">
              Chuyến đi riêng tư
            </Badge>
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center text-xs text-coastal-slate pt-2">
          ViGo Frontend Engine • Sẵn sàng bước sang <strong>Giai đoạn 1 (Module Xác thực & Phiên làm việc)</strong>.
        </div>
      </div>
    </div>
  );
}
