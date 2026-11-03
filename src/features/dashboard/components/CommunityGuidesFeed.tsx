import { POPULAR_COMMUNITY_GUIDES } from '../data/communityGuides';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Sparkles, Heart, GitFork, ArrowRight, MapPin } from 'lucide-react';
import { toast } from 'sonner';

export function CommunityGuidesFeed() {
  const handleForkGuide = (guideTitle: string) => {
    toast.success('Đã lưu lịch trình mẫu!', {
      description: `Lịch trình "${guideTitle}" đã được sao chép vào bộ sưu tập của bạn.`,
    });
  };

  return (
    <div className="space-y-6 text-left">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-[#E5750E]" />
            Cộng Đồng Đề Xuất
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Các lịch trình xuất sắc được biên soạn bởi cộng đồng du lịch ViGo.
          </p>
        </div>

        <Badge variant="orange">Khám phá phổ biến</Badge>
      </div>

      {/* Guides Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {POPULAR_COMMUNITY_GUIDES.map((guide) => (
          <div
            key={guide.id}
            className="group relative flex flex-col overflow-hidden rounded-[20px] bg-white border border-[#E2E8F0] shadow-xs hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
          >
            {/* Cover */}
            <div className="relative h-44 w-full overflow-hidden bg-slate-100">
              <img
                src={guide.coverUrl}
                alt={guide.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/10 to-transparent" />

              {/* Tags */}
              <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                {guide.tags.map((t, i) => (
                  <Badge key={i} variant="orange" size="sm">
                    {t}
                  </Badge>
                ))}
              </div>

              {/* Destination badge */}
              <div className="absolute bottom-2.5 left-3 flex items-center gap-1.5 text-white text-xs font-medium">
                <MapPin className="h-3.5 w-3.5 text-orange-400" />
                <span>{guide.destination} • {guide.duration}</span>
              </div>
            </div>

            {/* Content */}
            <div className="flex flex-1 flex-col p-5 space-y-4">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 line-clamp-2 leading-snug group-hover:text-[#FF6500] transition-colors">
                {guide.title}
              </h3>

              {/* Author and stats */}
              <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <Avatar src={guide.authorAvatar} name={guide.author} size="sm" />
                  <span className="font-medium text-slate-700 truncate max-w-[120px]">
                    {guide.author}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1 text-slate-500">
                    <Heart className="h-3.5 w-3.5 text-rose-500 fill-rose-500" />
                    {guide.likesCount}
                  </span>
                  <span className="flex items-center gap-1 text-slate-500">
                    <GitFork className="h-3.5 w-3.5 text-orange-500" />
                    {guide.forksCount}
                  </span>
                </div>
              </div>

              {/* Fork button */}
              <div className="pt-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleForkGuide(guide.title)}
                  className="w-full text-xs font-semibold rounded-full"
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Sao Chép Lịch Trình Này
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

