import { Link } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  Compass,
  Sparkles,
  Users,
  Vote,
  MapPin,
  Wallet,
  ArrowRight,
  CheckCircle,
  Star,
  ShieldCheck,
} from 'lucide-react';
import { landingStats, pressMentions, userReviews } from '../data/landingMockData';

export default function LandingPage() {
  const { isAuthenticated } = useAuthStore();
  const exploreTarget = isAuthenticated ? '/home' : '/login';

  const features = [
    {
      icon: <Users className="h-6 w-6 text-[#FF6500]" />,
      title: 'Lập Kế Hoạch Đa Người Dùng',
      description:
        'Cùng bạn bè thêm địa điểm, sắp xếp timeline và đồng bộ thời gian thực trên cùng một canvas làm việc trực quan.',
    },
    {
      icon: <Vote className="h-6 w-6 text-[#FF6500]" />,
      title: 'Biểu Quyết Dân Chủ & Dropzone',
      description:
        'Kéo thả địa điểm vào Smart Dropzone để mở bình chọn. Tự động chuyển phương án vào lịch trình khi đạt đồng thuận.',
    },
    {
      icon: <MapPin className="h-6 w-6 text-[#FF6500]" />,
      title: 'Bản Đồ Lộ Trình Tương Tác',
      description:
        'Tích hợp bản đồ Leaflet & Goong Maps với marker đánh số thứ tự, vẽ tuyến đường ô tô/xe máy và ước tính quãng đường theo từng ngày.',
    },
    {
      icon: <Wallet className="h-6 w-6 text-[#FF6500]" />,
      title: 'Chia Sẻ & Quyết Toán Chi Phí',
      description:
        'Ghi nhận chi tiêu nhóm, tự động tính toán bù trừ công nợ tối giản để ai cũng rõ ràng, minh bạch tài chính.',
    },
  ];

  const destinations = [
    {
      name: 'Đà Nẵng & Hội An',
      image: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=600&auto=format&fit=crop&q=80',
      tripsCount: '1.240 chuyến đi',
    },
    {
      name: 'Hà Giang Hùng Vĩ',
      image: 'https://images.unsplash.com/photo-1528127269322-539801943592?w=600&auto=format&fit=crop&q=80',
      tripsCount: '860 chuyến đi',
    },
    {
      name: 'Phú Quốc Nắng Vàng',
      image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&auto=format&fit=crop&q=80',
      tripsCount: '2.100 chuyến đi',
    },
    {
      name: 'Đà Lạt Mộng Mơ',
      image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop&q=80',
      tripsCount: '3.420 chuyến đi',
    },
  ];

  return (
    <div className="space-y-24 pb-20 text-slate-900">
      {/* 1. Hero Section */}
      <section className="relative pt-6 sm:pt-12 text-center space-y-6 max-w-4xl mx-auto px-4">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-50 border border-orange-200 text-orange-900 text-xs sm:text-sm font-bold tracking-wide">
          <Sparkles className="h-4 w-4 text-[#FF6500]" />
          Nền Tảng Lập Kế Hoạch Chuyến Đi Nhóm
        </div>

        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 leading-[1.15]">
          Cùng Bạn Bè Biến Mọi Chuyến Đi Thành{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-slate-900 via-orange-600 to-[#FF6500]">
            Kỷ Niệm Đáng Nhớ
          </span>
        </h1>

        <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
          Xóa bỏ chuỗi tin nhắn hỗn loạn trên chat nhóm. ViGo hợp nhất tìm kiếm địa điểm, biểu quyết mốc giờ và chia tiền minh bạch trên một không gian làm việc cộng tác duy nhất.
        </p>

        {/* CTA Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3.5">
          <Link to={exploreTarget} className="w-full sm:w-auto">
            <Button
              variant="cta"
              className="w-full sm:w-auto px-8 text-base shadow-lg shadow-orange-500/25"
              rightIcon={<ArrowRight className="h-5 w-5" />}
            >
              Bắt Đầu Chuyến Đi Ngay
            </Button>
          </Link>

          <a href="#tinh-nang" className="w-full sm:w-auto">
            <Button
              variant="secondary"
              className="w-full sm:w-auto px-6 text-base"
              leftIcon={<Compass className="h-5 w-5 text-slate-900" />}
            >
              Tìm Hiểu Tính Năng
            </Button>
          </a>
        </div>

        {/* Trust metrics */}
        <div className="pt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <CheckCircle className="h-4 w-4 text-slate-900" />
            <span>Miễn phí 100% cho nhóm bạn</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="flex text-[#FF6500]">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star key={i} className="h-3.5 w-3.5 fill-current" />
              ))}
            </div>
            <span>4.9/5 từ hơn 10.000 nhóm</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-slate-900" />
            <span>Đồng bộ tức thời đa thiết bị</span>
          </div>
        </div>
      </section>

      {/* 2. Visual App Preview Mockup */}
      <section className="max-w-5xl mx-auto px-4">
        <div className="relative rounded-[28px] overflow-hidden border border-slate-200 shadow-2xl bg-white p-2 sm:p-4">
          <div className="rounded-[20px] overflow-hidden bg-slate-900 border border-slate-800">
            <img
              src="https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=1400&auto=format&fit=crop&q=85"
              alt="ViGo Collaborative Canvas Preview"
              className="w-full h-[360px] sm:h-[480px] object-cover opacity-90"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end p-6 sm:p-10">
              <div className="text-white text-left space-y-2">
                <Badge variant="orange">Trải Nghiệm Canvas 3 Cột</Badge>
                <h3 className="text-xl sm:text-2xl font-bold">
                  Không Gian Lập Kế Hoạch Thông Minh & Tương Tác Trực Tuyến
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
                  Quan sát các thành viên cùng lúc thả đề xuất vào Smart Dropzone, thảo luận lộ trình, bình chọn địa điểm và theo dõi quãng đường di chuyển trực quan trên bản đồ.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Social Proof Reviews Section (From Stitch) */}
      <section className="max-w-5xl mx-auto px-4 space-y-10">
        <div className="text-center space-y-3">
          <Badge variant="orange">Cộng Đồng Du Khách</Badge>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Được Hàng Triệu Du Khách Tin Dùng Trên Khắp Thế Giới
          </h2>
          <p className="text-sm text-slate-600 max-w-xl mx-auto">
            Lắng nghe chia sẻ thực tế từ các nhóm bạn, gia đình và blogger du lịch sau những chuyến đi đáng nhớ cùng ViGo.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-left">
          {userReviews.map((review, idx) => (
            <div
              key={idx}
              className="bg-white p-6 rounded-[24px] border border-[#E2E8F0] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-1 text-amber-400 mb-3.5">
                  {Array.from({ length: review.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="text-slate-700 text-sm leading-relaxed font-medium">
                  {review.content}
                </p>
              </div>
              <div className="mt-5 flex items-center gap-3 pt-4 border-t border-slate-100">
                <div
                  className={`w-10 h-10 rounded-full ${review.avatarBg} ${review.avatarColor} flex items-center justify-center font-bold text-sm shrink-0`}
                >
                  {review.avatarInitials}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">{review.name}</div>
                  <div className="text-xs text-slate-500 truncate">{review.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Features Matrix */}
      <section id="tinh-nang" className="max-w-5xl mx-auto px-4 space-y-12">
        <div className="text-center space-y-3">
          <Badge variant="orange">Giải Pháp Toàn Diện</Badge>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Mọi Công Cụ Bạn Cần Cho Một Chuyến Đi Hoàn Hảo
          </h2>
          <p className="text-sm text-slate-600 max-w-xl mx-auto">
            Được thiết kế dựa trên trải nghiệm du lịch thực tế của các nhóm bạn trẻ tại Việt Nam.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {features.map((f, i) => (
            <div
              key={i}
              className="rounded-[24px] bg-white border border-[#E2E8F0] p-7 text-left space-y-3 hover:border-[#FF6500] hover:shadow-md transition-all duration-200"
            >
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 border border-orange-100 shadow-xs">
                {f.icon}
              </div>
              <h3 className="text-lg font-bold text-slate-900">{f.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {f.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Press Mentions & High-Impact Stats (From Stitch) */}
      <section className="max-w-5xl mx-auto px-4 space-y-12">
        {/* Press Quotes Grid */}
        <div className="text-center space-y-6">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            Được Đưa Tin Bởi Các Tạp Chí Uy Tín
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 items-center justify-center">
            {pressMentions.map((press, idx) => (
              <div key={idx} className="flex flex-col items-center group">
                <span className={`text-2xl ${press.fontClass} group-hover:text-slate-900 transition-colors`}>
                  {press.name}
                </span>
                <p className="text-[11px] text-slate-500 mt-1.5 italic max-w-[200px] leading-snug">
                  "{press.quote}"
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Big Stats Band (Stitch Highlight Band) */}
        <div className="rounded-[32px] bg-gradient-to-b from-orange-50/60 via-white to-slate-50/50 border border-orange-100 p-8 sm:p-12 shadow-sm text-center grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
          {landingStats.map((stat, idx) => {
            const isMiddle = idx === 1;
            return (
              <div
                key={idx}
                className={isMiddle ? 'border-y md:border-y-0 md:border-x border-slate-200/80 py-6 md:py-0' : ''}
              >
                {stat.highlight ? (
                  <div className="text-4xl sm:text-5xl font-extrabold text-[#FF6500] tracking-tight flex items-center justify-center gap-1.5">
                    <span>{stat.value}</span>
                    <Star className="h-8 w-8 sm:h-9 sm:w-9 fill-[#FF6500] text-[#FF6500]" />
                  </div>
                ) : (
                  <div className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
                    {stat.value}
                  </div>
                )}
                <div className="mt-2 text-sm sm:text-base font-semibold text-slate-600">
                  {stat.label}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Popular Destinations */}
      <section className="max-w-5xl mx-auto px-4 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-left">
          <div>
            <Badge variant="orange">Khám Phá Điểm Đến</Badge>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
              Điểm Đến Yêu Thích Của Cộng Đồng ViGo
            </h2>
          </div>
          <Link to={exploreTarget} className="text-xs font-bold text-[#FF6500] hover:underline flex items-center gap-1">
            Xem tất cả điểm đến <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {destinations.map((dest, idx) => (
            <Link
              key={idx}
              to={exploreTarget}
              className="group relative h-64 overflow-hidden rounded-[20px] bg-slate-100 shadow-xs hover:shadow-lg transition-all duration-300"
            >
              <img
                src={dest.image}
                alt={dest.name}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 text-left text-white space-y-0.5">
                <div className="text-sm font-bold truncate group-hover:text-orange-400 transition-colors">
                  {dest.name}
                </div>
                <div className="text-[11px] text-slate-300">{dest.tripsCount}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 7. Bottom Call to Action */}
      <section className="max-w-3xl mx-auto px-4">
        <div
          className="relative overflow-hidden rounded-[28px] bg-white text-slate-900 p-8 sm:p-12 text-center space-y-6 shadow-xl border border-slate-200/80 bg-no-repeat"
          style={{
            backgroundImage: `url('/images/cta-banner-bg.png')`,
            backgroundSize: '108% 108%',
            backgroundPosition: 'center',
          }}
        >
          <div className="relative z-10 space-y-2">
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-slate-900">
              Sẵn Sàng Cho Chuyến Phiêu Lưu Cùng Bạn Bè?
            </h2>
            <p className="text-sm sm:text-base text-slate-600 max-w-lg mx-auto font-medium">
              Tạo chuyến đi đầu tiên chỉ trong 30 giây. Không cần thẻ tín dụng, trải nghiệm miễn phí trọn đời.
            </p>
          </div>

          <div className="relative z-10">
            <Link to={exploreTarget}>
              <Button
                variant="cta"
                className="px-8 text-base shadow-lg shadow-orange-500/25 text-white"
                rightIcon={<ArrowRight className="h-5 w-5 text-white" />}
              >
                Bắt Đầu Ngay Hôm Nay
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
