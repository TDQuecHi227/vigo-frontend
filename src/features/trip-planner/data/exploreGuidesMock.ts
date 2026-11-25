/**
 * ============================================================================
 * TODO: TÍCH HỢP API LỊCH TRÌNH MẪU (ITINERARY TEMPLATES API INTEGRATION)
 * ============================================================================
 * Hiện tại Backend (com.vigo_be.modules.template) đang trong quá trình phát triển
 * và chưa hoàn thiện các endpoint công khai (ví dụ: GET /templates, GET /itinerary-templates).
 *
 * TẠM THỜI:
 * - Sử dụng `DEFAULT_COMMUNITY_GUIDES` (dataMock) cho khu vực Khám phá cẩm nang cộng đồng.
 * - Danh sách điểm đến đề xuất bên dưới vẫn được gọi trực tiếp từ API thực: GET /places/destinations.
 *
 * KHI BACKEND HOÀN THIỆN:
 * 1. Tạo file `src/features/trip-planner/api/templateApi.ts` gọi GET /templates.
 * 2. Gọi API trong `TripPlannerPage.tsx` và truyền dữ liệu thật vào `ExploreGuidesCarousel`.
 * 3. Xóa hoặc chuyển file mock này thành fallback dữ liệu dự phòng.
 * ============================================================================
 */

export interface CommunityGuideItem {
  id: string;
  title: string;
  subtitle: string;
  coverImage: string;
  author: string;
  authorAvatar?: string;
  authorInitial?: string;
  destinationTag?: string;
  totalDays?: number;
}

export const DEFAULT_COMMUNITY_GUIDES: CommunityGuideItem[] = [
  {
    id: 'guide-1',
    title: 'Cẩm nang du lịch Việt Nam – Mara Smith',
    subtitle: 'Cẩm nang nổi bật từ thành viên cộng đồng ViGo',
    coverImage:
      'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=600&q=80',
    author: 'Mara Smith',
    authorAvatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80',
    destinationTag: 'Hà Nội & Miền Bắc',
    totalDays: 7,
  },
  {
    id: 'guide-2',
    title: '10 ngày trải nghiệm Việt Nam – Shayna...',
    subtitle: 'Cẩm nang nổi bật từ thành viên cộng đồng ViGo',
    coverImage:
      'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=600&q=80',
    author: 'Shayna Grife',
    authorInitial: 'S',
    destinationTag: 'Ninh Bình & Tràng An',
    totalDays: 10,
  },
  {
    id: 'guide-3',
    title: 'Hành trình khám phá Việt Nam – Cloda...',
    subtitle: 'Cẩm nang nổi bật từ thành viên cộng đồng ViGo',
    coverImage:
      'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80',
    author: 'Cloda Curran',
    authorInitial: 'C',
    destinationTag: 'Đà Nẵng & Hội An',
    totalDays: 5,
  },
  {
    id: 'guide-4',
    title: 'Khám phá văn hóa & ẩm thực phố cổ – Alex Tran',
    subtitle: 'Cẩm nang nổi bật từ thành viên cộng đồng ViGo',
    coverImage:
      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=80',
    author: 'Alex Tran',
    authorInitial: 'A',
    destinationTag: 'Phố Cổ Hà Nội',
    totalDays: 3,
  },
  {
    id: 'guide-5',
    title: 'Hành trình di sản miền Trung: Huế – Đà Nẵng – Hội An',
    subtitle: 'Lộ trình tối ưu cho gia đình và nhóm bạn trẻ',
    coverImage:
      'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=600&q=80',
    author: 'Minh Thảo',
    authorInitial: 'M',
    destinationTag: 'Miền Trung',
    totalDays: 4,
  },
  {
    id: 'guide-6',
    title: 'Food Tour Sài Gòn – 100 món ngon ngõ hẻm',
    subtitle: 'Tuyển tập quán ăn được dân bản địa yêu thích nhất',
    coverImage:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80',
    author: 'Hoàng Nam',
    authorInitial: 'H',
    destinationTag: 'TP. Hồ Chí Minh',
    totalDays: 3,
  },
];

