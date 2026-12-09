import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { sampleDestinations, type DestinationSample } from '../data/landingMockData';
import { LandingHeroSection } from '../components/LandingHeroSection';
import { TravelerTypesSection } from '../components/TravelerTypesSection';
import { CollaborationBentoSection } from '../components/CollaborationBentoSection';
import { PlannerPreviewShowcase } from '../components/PlannerPreviewShowcase';
import { HowItWorksSection } from '../components/HowItWorksSection';
import { AllInOnePassSection } from '../components/AllInOnePassSection';
import { FaqSection } from '../components/FaqSection';
import { DestinationPreviewModal } from '../components/DestinationPreviewModal';
import { ScrollProgressBar } from '../components/ScrollProgressBar';
import { ScrollReveal } from '../components/ScrollReveal';

export default function LandingPage() {
  const { isAuthenticated } = useAuthStore();
  const location = useLocation();
  const primaryStartRoute = isAuthenticated ? '/home' : '/register';
  const primaryStartState = isAuthenticated ? undefined : { returnTo: '/' };
  const primaryStartLabel = isAuthenticated ? 'Vào bảng điều khiển' : 'Tạo chuyến đi ngay';

  const [selectedDestination, setSelectedDestination] = useState<DestinationSample | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const activeDestination = location.pathname === '/' ? selectedDestination : null;

  return (
    <div className="relative isolate overflow-x-clip space-y-20 sm:space-y-24 pb-20 text-ink-primary">
      <ScrollProgressBar />

      {/* 1. Hero + Value Strip + Problem Statement */}
      <LandingHeroSection
        primaryStartRoute={primaryStartRoute}
        primaryStartState={primaryStartState}
        primaryStartLabel={primaryStartLabel}
      />

      {/* 2. Traveler Types (Cá nhân - Cặp đôi & Gia đình - Nhóm bạn thân) */}
      <TravelerTypesSection
        primaryStartRoute={primaryStartRoute}
        primaryStartState={primaryStartState}
      />

      {/* 3. 2x2 Bento Grid (#tinh-nang) */}
      <CollaborationBentoSection />

      {/* 4. Interactive Product Showcase (#xem-truoc) */}
      <PlannerPreviewShowcase />

      {/* 5. 3-Step Zig-Zag How It Works (#cach-hoat-dong) */}
      <HowItWorksSection
        primaryStartRoute={primaryStartRoute}
        primaryStartState={primaryStartState}
      />

      {/* 6. Privacy & Free Web App Commitments */}
      <ScrollReveal>
        <AllInOnePassSection
          primaryStartRoute={primaryStartRoute}
          primaryStartState={primaryStartState}
        />
      </ScrollReveal>

      {/* 7. Sample Destinations (#diem-den) */}
      <section id="diem-den" className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8 scroll-mt-24">
        <ScrollReveal className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-ink-primary tracking-tight leading-[1.2] text-balance">
            Những cung đường gợi ý cho nhóm bạn
          </h2>
          <p className="text-sm text-ink-secondary max-w-md leading-relaxed">
            Bấm vào từng điểm đến để xem nhanh lịch trình 3 ngày 2 đêm mẫu trước khi tự tạo chuyến đi riêng.
          </p>
        </div>

        <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-5 sm:overflow-visible">
          {sampleDestinations.map((dest) => {
            const smallImage =
              dest.imageSmall ?? (dest.image.includes('w=800') ? dest.image.replace('w=800', 'w=400') : undefined);
            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => setSelectedDestination(dest)}
                aria-label={`Xem lịch trình mẫu ${dest.name} (${dest.tagline})`}
                className="group relative w-[74vw] max-w-[260px] shrink-0 snap-start sm:w-auto sm:max-w-none h-64 overflow-hidden rounded-[22px] bg-ink-primary shadow-sm hover:shadow-md transition-shadow duration-200 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                {failedImages[dest.id] ? (
                  <div className="absolute inset-0 bg-primary" />
                ) : (
                  <img
                    src={dest.image}
                    srcSet={smallImage ? `${smallImage} 400w, ${dest.image} 800w` : undefined}
                    sizes={smallImage ? '(max-width: 639px) 260px, (max-width: 1023px) 45vw, 240px' : undefined}
                    alt=""
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    loading="lazy"
                    onError={() => setFailedImages((prev) => ({ ...prev, [dest.id]: true }))}
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-primary/95 via-ink-primary/80 to-transparent pt-12 pb-4 px-4 text-white space-y-0.5">
                  <div className="text-base font-bold leading-snug truncate">{dest.name}</div>
                  <div className="text-xs text-white/90 leading-snug line-clamp-2">{dest.tagline}</div>
                </div>
              </button>
            );
          })}
        </div>
        </ScrollReveal>
      </section>

      {/* 8. FAQ Accordion (#hoi-dap) */}
      <FaqSection />

      {activeDestination && (
        <DestinationPreviewModal
          destination={activeDestination}
          allDestinations={sampleDestinations}
          onSelectDestination={setSelectedDestination}
          onClose={() => setSelectedDestination(null)}
          isAuthenticated={isAuthenticated}
        />
      )}
    </div>
  );
}
