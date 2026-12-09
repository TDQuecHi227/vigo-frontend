import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/utils/cn';
import { HeroVisual } from './HeroVisual';
import { ScrollReveal } from './ScrollReveal';
import { marketingCtaLinkClass, marketingSecondaryLinkClass } from './marketingStyles';

interface LandingHeroSectionProps {
  primaryStartRoute: string;
  primaryStartState?: { returnTo: string };
  primaryStartLabel: string;
}

const VALUE_STRIP_ITEMS = [
  {
    title: 'Cập nhật tức thì cho cả nhóm',
    description: 'Mọi thao tác kéo-thả lịch trình và bình chọn hiển thị ngay trên màn hình mọi người.',
  },
  {
    title: 'Tối ưu cho nhóm đến 15 người',
    description: 'Mời bạn bè qua email hoặc đường dẫn, chọn rõ ai được sửa và ai chỉ xem.',
  },
  {
    title: 'Mở mượt trên mọi trình duyệt',
    description: 'Giao diện gọn gàng cho cả máy tính và điện thoại, không cần cài thêm ứng dụng.',
  },
] as const;

export function LandingHeroSection({
  primaryStartRoute,
  primaryStartState,
  primaryStartLabel,
}: LandingHeroSectionProps) {
  const location = useLocation();

  const handleScrollToPreview = () => {
    if (location.hash === '#diem-den') {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      document.getElementById('diem-den')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-14 space-y-10">
      {/* 2-Column Asymmetric Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
        {/* Left: Clean Editorial Copy (No icons in heading or CTAs) */}
        <div className="lg:col-span-6 space-y-6 text-left">
          <h1 className="vigo-hero-enter text-3xl sm:text-5xl lg:text-[44px] xl:text-[52px] font-extrabold tracking-tight text-ink-primary leading-[1.15]">
            <span className="block">Một chuyến đi,</span>
            <span className="block">một kế hoạch,</span>
            <span className="block sm:whitespace-nowrap">cả nhóm cùng chốt.</span>
          </h1>

          <p
            style={{ animationDelay: '70ms' }}
            className="vigo-hero-enter text-base sm:text-lg text-ink-secondary max-w-xl leading-relaxed text-pretty"
          >
            Tạm biệt cảnh trôi tin nhắn, rối bảng tính và thất lạc ảnh chụp. ViGo gom trọn lịch trình, bản đồ di chuyển,
            chia tiền nhóm và album kỷ niệm vào một không gian chung duy nhất.
          </p>

          <div
            style={{ animationDelay: '140ms' }}
            className="vigo-hero-enter flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1"
          >
            <Link
              to={primaryStartRoute}
              state={primaryStartState}
              className={cn(marketingCtaLinkClass, 'min-h-12 px-7 py-3 text-sm sm:text-base')}
            >
              {primaryStartLabel}
            </Link>

            <Link
              to="/#diem-den"
              onClick={handleScrollToPreview}
              className={cn(marketingSecondaryLinkClass, 'min-h-12 px-6 py-3 text-sm sm:text-base')}
            >
              Khám phá lịch trình mẫu
            </Link>
          </div>
        </div>

        {/* Right: Hero Visual with Photo + Floating Poll & Trip Summary Cards */}
        <div className="lg:col-span-6">
          <HeroVisual />
        </div>
      </div>

      {/* 3 Horizontal Value Strip Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {VALUE_STRIP_ITEMS.map((item, idx) => (
          <ScrollReveal key={item.title} delayMs={idx * 60} className="h-full">
            <div className="h-full rounded-2xl border border-border-subtle bg-white p-5 space-y-1.5 shadow-2xs hover:-translate-y-0.5 transition-transform duration-200">
              <h2 className="text-sm font-extrabold text-ink-primary">{item.title}</h2>
              <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">{item.description}</p>
            </div>
          </ScrollReveal>
        ))}
      </div>

      {/* Problem Statement Banner */}
      <ScrollReveal>
        <div className="rounded-[24px] border border-border-subtle bg-surface p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
          <img
            src="/images/dest-sapa-400.jpg"
            alt="Cảnh núi non Sa Pa"
            className="w-full sm:w-40 h-32 sm:h-28 rounded-2xl object-cover shrink-0 bg-border-subtle"
          />
          <div className="space-y-2 text-center sm:text-left flex-1 min-w-0">
            <p className="text-base sm:text-lg font-bold text-ink-primary leading-relaxed text-pretty">
              “Thay vì mở cùng lúc nhóm chat, bản đồ, bảng tính chia tiền và thư mục ảnh rời rạc, cả nhóm chỉ cần một
              đường link ViGo để chốt điểm đến, xem lộ trình, chia tiền rõ ràng và gom ảnh theo từng hoạt động.”
            </p>
            <div className="text-xs font-semibold text-ink-secondary">
              Trải nghiệm du lịch nhóm liền mạch trên ViGo
            </div>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
