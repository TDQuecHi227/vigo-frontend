export interface CommunityGuide {
  id: string;
  title: string;
  destination: string;
  duration: string;
  estimatedCost: number;
  author: string;
  authorAvatar: string;
  likesCount: number;
  forksCount: number;
  coverUrl: string;
  tags: string[];
}

export const POPULAR_COMMUNITY_GUIDES: CommunityGuide[] = [
  {
    id: 'guide-01',
    title: 'Food Tour Hải Phòng 2N1Đ: Bánh đa cua, trà cúc & cà phê cốt dừa',
    destination: 'Hải Phòng',
    duration: '2N1Đ',
    estimatedCost: 1500000,
    author: 'Hoàng Linh',
    authorAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    likesCount: 142,
    forksCount: 38,
    coverUrl: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&auto=format&fit=crop&q=80',
    tags: ['Ẩm thực', 'Ngắn ngày', 'Tiết kiệm'],
  },
  {
    id: 'guide-02',
    title: 'Trekking Tà Xùa săn mây & ngắm hoàng hôn sống lưng khủng long',
    destination: 'Sơn La',
    duration: '3N2Đ',
    estimatedCost: 3200000,
    author: 'Minh Tuấn',
    authorAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
    likesCount: 289,
    forksCount: 95,
    coverUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&auto=format&fit=crop&q=80',
    tags: ['Trekking', 'Săn mây', 'Thiên nhiên'],
  },
  {
    id: 'guide-03',
    title: 'Quy Nhơn - Phú Yên: Xứ hoa vàng cỏ xanh & Kỳ Co biển biếc',
    destination: 'Bình Định & Phú Yên',
    duration: '4N3Đ',
    estimatedCost: 5500000,
    author: 'Ngọc Ánh',
    authorAvatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150&auto=format&fit=crop&q=80',
    likesCount: 512,
    forksCount: 180,
    coverUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80',
    tags: ['Biển đảo', 'Nghỉ dưỡng', 'Chụp ảnh đẹp'],
  },
];

