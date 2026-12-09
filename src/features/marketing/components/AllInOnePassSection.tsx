import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';

interface AllInOnePassSectionProps {
  primaryStartRoute: string;
  primaryStartState?: { returnTo: string };
}

const PRIVACY_COMMITMENTS = [
  {
    title: 'Chỉ thành viên được mời mới xem được',
    description: 'Lịch trình, khoản chi và ảnh chụp của chuyến đi luôn được giữ riêng tư trong nhóm.',
  },
  {
    title: 'Ai sửa gì, trả khoản nào đều rõ ràng',
    description: 'Mọi thay đổi lịch trình hay xác nhận đã trả tiền đều được ghi lại để cả nhóm dễ kiểm tra.',
  },
  {
    title: 'Chia tiền gọn nhẹ, không cần liên kết thẻ',
    description: 'ViGo tính sẵn ai gửi lại cho ai bao nhiêu, nhóm tự chuyển khoản bên ngoài rồi bấm xác nhận.',
  },
] as const;

export function AllInOnePassSection({
  primaryStartRoute,
  primaryStartState,
}: AllInOnePassSectionProps) {
  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
      <div className="text-center space-y-2.5 max-w-2xl mx-auto">
        <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-ink-primary leading-[1.2] text-balance">
          Chuyến đi của nhóm, chỉ nhóm mình biết
        </h2>
        <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
          Mở bảng lịch trình riêng, rủ bạn bè vào cùng xếp lịch mà không tốn phí.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Brand Teal Card */}
        <div className="lg:col-span-5">
          <div className="relative overflow-hidden rounded-[28px] bg-secondary-hover text-white p-7 sm:p-8 shadow-xl min-h-[250px] flex flex-col justify-between">
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full opacity-15"
              viewBox="0 0 400 260"
              fill="none"
            >
              <path
                d="M-30 180 C 60 110, 170 230, 270 140 C 330 85, 380 120, 430 90"
                stroke="white"
                strokeWidth="2"
              />
              <path
                d="M-30 215 C 80 155, 190 250, 300 175 C 350 140, 390 165, 430 145"
                stroke="white"
                strokeWidth="1.5"
              />
            </svg>

            <div className="relative space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-white/90">
                DÙNG NGAY TRÊN TRÌNH DUYỆT
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Lên kèo nhóm hoàn toàn miễn phí
              </div>
              <p className="text-xs sm:text-sm text-white/95 leading-relaxed">
                Không cần tải app — mở trọn bộ tính năng cộng tác cho nhóm đến 15 người.
              </p>
            </div>

            <div className="relative pt-8">
              <Link
                to={primaryStartRoute}
                state={primaryStartState}
                className="inline-flex items-center justify-center min-h-[44px] rounded-full bg-card text-secondary-hover hover:bg-surface px-5 py-2.5 text-xs sm:text-sm font-extrabold shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Tạo chuyến đi đầu tiên →
              </Link>
            </div>
          </div>
        </div>

        {/* Right: 3 Clear Commitments */}
        <div className="lg:col-span-7 space-y-5">
          {PRIVACY_COMMITMENTS.map((item) => (
            <div key={item.title} className="flex items-start gap-3">
              <Check className="mt-1 w-4 h-4 text-secondary-hover stroke-[2.5] shrink-0" aria-hidden="true" />
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-ink-primary">{item.title}</h3>
                <p className="text-sm text-ink-secondary leading-relaxed">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
