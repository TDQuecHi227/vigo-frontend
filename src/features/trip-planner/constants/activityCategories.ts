import type { LucideIcon } from 'lucide-react';
import {
  Utensils,
  Camera,
  Hotel,
  Film,
  ShoppingBag,
  Bus,
  MapPin,
} from 'lucide-react';
import type { PlaceCategory } from '@/features/place/types/place.types';

export type PlaceCategoryId = PlaceCategory;

export interface ActivityCategoryItem {
  id: PlaceCategoryId;
  name: string;
  description: string;
  icon: LucideIcon;
}

export const ACTIVITY_CATEGORIES: ActivityCategoryItem[] = [
  {
    id: 'FOOD',
    name: 'Ăn uống & Cà phê',
    description: 'Nhà hàng, quán ăn địa phương, cà phê, đồ uống',
    icon: Utensils,
  },
  {
    id: 'SIGHTSEEING',
    name: 'Tham quan & Check-in',
    description: 'Danh lam thắng cảnh, di tích, bãi biển, cảnh đẹp tự nhiên',
    icon: Camera,
  },
  {
    id: 'ACCOMMODATION',
    name: 'Lưu trú & Nghỉ dưỡng',
    description: 'Khách sạn, homestay, resort, điểm nghỉ chân',
    icon: Hotel,
  },
  {
    id: 'ENTERTAINMENT',
    name: 'Vui chơi & Giải trí',
    description: 'Khu vui chơi, bảo tàng, rạp phim, giải trí về đêm',
    icon: Film,
  },
  {
    id: 'SHOPPING',
    name: 'Mua sắm & Chợ',
    description: 'Chợ đêm, chợ truyền thống, trung tâm thương mại, đặc sản',
    icon: ShoppingBag,
  },
  {
    id: 'TRANSPORT',
    name: 'Di chuyển & Tiện ích',
    description: 'Sân bay, ga tàu, bến xe, thuê xe, gửi xe',
    icon: Bus,
  },
  {
    id: 'OTHER',
    name: 'Hoạt động khác',
    description: 'Các điểm dừng chân hoặc hoạt động tự do khác',
    icon: MapPin,
  },
];

export const getCategoryById = (id?: string | null): ActivityCategoryItem | undefined => {
  if (!id) return undefined;
  const normalized = id.trim().toLowerCase();
  return ACTIVITY_CATEGORIES.find(
    (item) => item.id.toLowerCase() === normalized || item.name.toLowerCase() === normalized
  );
};

export const resolveActivityCategoryId = (raw?: string | null): PlaceCategoryId | undefined => {
  return getCategoryById(raw)?.id;
};
