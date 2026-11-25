/**
 * @file landingMockData.ts
 * @description Dữ liệu tĩnh/giả lập phục vụ hiển thị trên Landing Page (Marketing).
 * @reference Xem tài liệu lộ trình chuyển đổi API tại: `docs/MOCK_DATA_REGISTRY.md`
 * 
 * TODO (Khi Backend có API):
 * 1. Thay thế `landingStats` bằng API `GET /api/public/landing-metrics`
 * 2. Thay thế `pressMentions` bằng API `GET /api/public/press-mentions`
 * 3. Thay thế `userReviews` bằng API `GET /api/public/featured-testimonials`
 */

export interface MetricStat {
  value: string;
  label: string;
  highlight?: boolean;
}

export interface PressMention {
  name: string;
  quote: string;
  fontClass: string;
}

export interface UserReview {
  name: string;
  role: string;
  avatarInitials: string;
  avatarBg: string;
  avatarColor: string;
  rating: number;
  content: string;
}

/**
 * 3 Chỉ số thống kê ấn tượng từ màn hình Stitch
 * Tham chiếu: projects/12662406915025948622/screens/0a649af9a1664b4eb19574f6b5da5294
 */
export const landingStats: MetricStat[] = [
  {
    value: '8 triệu+',
    label: 'Người dùng trên toàn cầu',
  },
  {
    value: '33K+',
    label: 'Đánh giá 5 sao từ du khách',
  },
  {
    value: '4.9',
    label: 'Trên App Store & Google Play',
    highlight: true,
  },
];

/**
 * Nhận định và trích dẫn từ các tạp chí công nghệ/du lịch uy tín
 */
export const pressMentions: PressMention[] = [
  {
    name: 'TechCrunch',
    quote: 'Công cụ lập kế hoạch tốt nhất cho du lịch nhóm',
    fontClass: 'font-serif font-black tracking-tighter text-slate-700',
  },
  {
    name: 'lifehacker',
    quote: 'Thay thế hoàn toàn bảng tính Excel truyền thống',
    fontClass: 'font-mono font-bold tracking-tight text-slate-700',
  },
  {
    name: 'TIME',
    quote: 'Top 5 ứng dụng du lịch không thể thiếu',
    fontClass: 'font-serif font-black tracking-widest text-slate-700',
  },
  {
    name: 'Forbes',
    quote: 'Trải nghiệm bản đồ cộng tác trực quan đỉnh cao',
    fontClass: 'font-sans font-bold tracking-tight text-slate-700',
  },
];

/**
 * Đánh giá chân thực từ cộng đồng du khách trải nghiệm ViGo
 */
export const userReviews: UserReview[] = [
  {
    name: 'Linh Đan',
    role: 'Du lịch tự túc • Hà Nội',
    avatarInitials: 'LĐ',
    avatarBg: 'bg-orange-100',
    avatarColor: 'text-[#FF6500]',
    rating: 5,
    content:
      '"Trước đây mỗi chuyến đi nhóm 6 người là một cơn ác mộng file Excel và cãi nhau ở group chat. ViGo đã cứu cả nhóm, vừa ghim bản đồ vừa chia tiền tự động!"',
  },
  {
    name: 'Hoàng Bách',
    role: 'Travel Blogger',
    avatarInitials: 'HB',
    avatarBg: 'bg-blue-100',
    avatarColor: 'text-blue-700',
    rating: 5,
    content:
      '"Tính năng tối ưu lộ trình trên bản đồ thực sự kỳ diệu. Chúng mình tiết kiệm gần 2 tiếng đi lòng vòng giữa các điểm check-in tại Tokyo."',
  },
  {
    name: 'Phương Thảo',
    role: 'Chuyến đi gia đình 4 người',
    avatarInitials: 'PT',
    avatarBg: 'bg-purple-100',
    avatarColor: 'text-purple-700',
    rating: 5,
    content:
      '"Cả gia đình mình cùng mở một màn hình trên iPad, ai thích đi đâu thả ghim vào đó rồi vote. Giao diện cực kỳ thân thiện và mượt mà."',
  },
  {
    name: 'Quang Huy',
    role: 'Kỹ sư phần mềm • TP.HCM',
    avatarInitials: 'QH',
    avatarBg: 'bg-emerald-100',
    avatarColor: 'text-emerald-700',
    rating: 5,
    content:
      '"Đồng bộ email vé máy bay và đặt phòng Agoda, Booking vào thẳng timeline chỉ với 1 thao tác forward. Không còn phải lục tìm xác nhận booking nữa!"',
  },
  {
    name: 'Mai Chi',
    role: 'Food Blogger',
    avatarInitials: 'MC',
    avatarBg: 'bg-rose-100',
    avatarColor: 'text-rose-700',
    rating: 5,
    content:
      '"Không thể tin được là phiên bản miễn phí đã quá đủ tính năng xịn sò thế này. Chế độ offline khi ra nước ngoài không có 4G cứu mạng cả team."',
  },
  {
    name: 'Tuấn Dũng',
    role: 'Phượt thủ chuyên nghiệp',
    avatarInitials: 'TD',
    avatarBg: 'bg-amber-100',
    avatarColor: 'text-amber-700',
    rating: 5,
    content:
      '"Giao diện chuẩn Collaborative Canvas nhưng tinh tế và hiện đại hơn. Rất tự hào khi có sản phẩm hỗ trợ ngôn ngữ Việt và gợi ý món ngon bản địa chuẩn xác như vậy."',
  },
];
