import { useState } from 'react';

const HERO_PHOTO_PRIMARY = '/images/hero-dalat.jpg';
const HERO_PHOTO_FALLBACK = '/images/dest-sapa-800.jpg';

const HERO_THUMB_PRIMARY = '/images/hero-dalat.jpg';
const HERO_THUMB_FALLBACK = '/images/dest-sapa-400.jpg';

export function HeroVisual() {
  const [heroSrc, setHeroSrc] = useState(HERO_PHOTO_PRIMARY);
  const [thumbSrc, setThumbSrc] = useState(HERO_THUMB_PRIMARY);

  return (
    <div className="relative mx-auto w-full max-w-[540px] sm:px-6 sm:py-8">
      {/* 1. Ảnh du lịch thực tế làm nền chính */}
      <div
        style={{ animationDelay: '80ms' }}
        className="vigo-hero-enter relative overflow-hidden rounded-[28px] bg-secondary-soft shadow-[0_24px_60px_rgba(34,34,34,0.12)]"
      >
        <img
          src={heroSrc}
          alt="Nhóm bạn du lịch Đà Lạt"
          onError={() => setHeroSrc(HERO_PHOTO_FALLBACK)}
          className="aspect-[4/3] w-full object-cover"
        />
        {/* Lớp phủ nhẹ giữ độ tương phản */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-primary/25 via-transparent to-transparent" />
      </div>

      {/* Wrapper giữ 2 card xếp gọn trên mobile (<640px) và nổi có góc nghiêng trên sm+ */}
      <div className="mt-3 grid grid-cols-1 gap-3 sm:mt-0 sm:block">
        {/* 2. Card nổi góc trên phải — Bình chọn ăn tối */}
        <div
          style={{ animationDelay: '150ms' }}
          className="vigo-hero-enter sm:absolute sm:-right-2 sm:top-2 z-10 w-full sm:w-[245px] sm:rotate-[2deg] transition-transform duration-300 sm:hover:rotate-0"
        >
          <div className="mb-1.5 hidden sm:flex justify-end pr-2">
            <span className="rounded-full bg-white border border-secondary-hover/40 px-3 py-1 text-[11px] font-bold text-secondary-hover shadow-sm">
              Bình chọn · Ăn tối
            </span>
          </div>

          <div className="rounded-2xl bg-card border border-border-subtle p-3.5 shadow-[0_18px_40px_rgba(34,34,34,0.12)]">
            <div className="mb-2 flex sm:hidden items-center justify-between">
              <span className="text-xs font-bold text-secondary-hover">Bình chọn · Ăn tối</span>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between rounded-xl bg-surface px-2.5 py-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-ink-primary">Lẩu gà lá é Tao Ngộ</p>
                  <p className="text-xs text-ink-secondary">Cách 1,2 km · 18:30</p>
                </div>
                <span className="ml-2 shrink-0 rounded-full bg-white border border-primary-hover/45 px-2 py-0.5 text-[11px] font-bold text-primary-active">
                  5 phiếu
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl px-2.5 py-1.5">
                <p className="truncate text-xs font-medium text-ink-secondary">Nướng ngói Cu Đức</p>
                <span className="ml-2 shrink-0 text-xs text-ink-secondary">2 phiếu</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Card nổi góc dưới trái — Tóm tắt chuyến đi & Chia tiền */}
        <div
          style={{ animationDelay: '220ms' }}
          className="vigo-hero-enter sm:absolute sm:-bottom-1 sm:-left-2 z-10 w-full sm:w-[255px] sm:-rotate-[2.5deg] transition-transform duration-300 sm:hover:rotate-0 rounded-2xl bg-card border border-border-subtle p-3.5 shadow-[0_18px_45px_rgba(34,34,34,0.14)]"
        >
          <div className="flex items-center justify-between gap-3">
            <img
              src={thumbSrc}
              alt="Đà Lạt 3N2Đ"
              onError={() => setThumbSrc(HERO_THUMB_FALLBACK)}
              className="h-11 w-11 shrink-0 rounded-xl object-cover bg-surface"
            />
            <div className="flex items-center gap-2 rounded-xl bg-primary-hover px-3 py-1.5 text-white">
              <div className="text-center leading-tight">
                <p className="text-xs font-bold">3</p>
                <p className="text-[11px]">Ngày</p>
              </div>
              <span className="h-5 w-px bg-white/35" aria-hidden="true" />
              <div className="text-center leading-tight">
                <p className="text-xs font-bold">6</p>
                <p className="text-[11px]">Người</p>
              </div>
            </div>
          </div>

          <div className="mt-3">
            <p className="text-sm font-bold text-ink-primary">Đà Lạt — Cầu Đất</p>
            <p className="text-xs text-ink-secondary">Lâm Đồng · 12 điểm đến</p>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-border-subtle pt-2.5">
            <p className="text-xs text-ink-secondary">
              Quỹ nhóm: <span className="font-bold text-ink-primary">4.200.000đ</span>
            </p>
            <div className="flex -space-x-1.5" aria-hidden="true">
              {[
                { initial: 'M', cls: 'bg-secondary-hover text-white' },
                { initial: 'L', cls: 'bg-primary-hover text-white' },
                { initial: 'H', cls: 'bg-ink-primary text-white' },
              ].map((member) => (
                <span
                  key={member.initial}
                  className={`flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[11px] font-bold ${member.cls}`}
                >
                  {member.initial}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
