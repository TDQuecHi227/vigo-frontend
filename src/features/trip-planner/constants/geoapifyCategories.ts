import type { LucideIcon } from 'lucide-react';
import {
  Camera,
  Hotel,
  Utensils,
  Film,
  Palmtree,
  Mountain,
  TreePine,
  Landmark,
  Umbrella,
  Tent,
  Plane,
  Bus,
  Key,
  SquareParking,
  CreditCard,
  HeartPulse,
  Info,
  ShoppingBag,
  Church,
  Snowflake,
  Trophy,
  Award,
  Ship,
  Users,
  Wine,
  Building2,
} from 'lucide-react';

export interface GeoapifyCategoryItem {
  id: string;
  name: string;
  description: string;
  icon: LucideIcon;
  groupId: 'core' | 'transport' | 'theme';
}

export interface GeoapifyCategoryGroup {
  id: 'core' | 'transport' | 'theme';
  title: string;
  subtitle: string;
  items: GeoapifyCategoryItem[];
}

export const GEOAPIFY_CATEGORY_GROUPS: GeoapifyCategoryGroup[] = [
  {
    id: 'core',
    title: 'Ăn chơi & Nghỉ dưỡng',
    subtitle: 'Tham quan, Lưu trú, Ăn uống, Trải nghiệm',
    items: [
      {
        id: 'catering',
        name: 'Quán ăn & Cà phê',
        description: 'Bữa sáng/trưa/tối, trà sữa, cà phê, quán ăn địa phương',
        icon: Utensils,
        groupId: 'core',
      },
      {
        id: 'tourism',
        name: 'Điểm tham quan & Check-in',
        description: 'Danh lam thắng cảnh, điểm chụp ảnh, di tích lịch sử',
        icon: Camera,
        groupId: 'core',
      },
      {
        id: 'accommodation',
        name: 'Khách sạn & Homestay',
        description: 'Check-in nhận phòng, nghỉ ngơi, resort, homestay',
        icon: Hotel,
        groupId: 'core',
      },
      {
        id: 'beach',
        name: 'Bãi biển & Tắm biển',
        description: 'Bãi tắm, khu nghỉ dưỡng ven biển, dạo biển ngắm hoàng hôn',
        icon: Umbrella,
        groupId: 'core',
      },
      {
        id: 'entertainment',
        name: 'Khu vui chơi & Nghệ thuật',
        description: 'Rạp phim, rạp xiếc, bảo tàng, thủy cung, công viên giải trí',
        icon: Film,
        groupId: 'core',
      },
      {
        id: 'leisure',
        name: 'Công viên & Thư giãn',
        description: 'Đi dạo công viên, picnic nhẹ, spa làm đẹp, massage',
        icon: Palmtree,
        groupId: 'core',
      },
      {
        id: 'natural',
        name: 'Sông núi & Cảnh đẹp tự nhiên',
        description: 'Khám phá sông, thác nước, leo núi, hang động',
        icon: Mountain,
        groupId: 'core',
      },
      {
        id: 'national_park',
        name: 'Vườn quốc gia & Khu bảo tồn',
        description: 'Trekking, khám phá hệ sinh thái hoang dã',
        icon: TreePine,
        groupId: 'core',
      },
      {
        id: 'heritage',
        name: 'Khu di sản văn hóa',
        description: 'Phố cổ, kinh thành, các di sản được công nhận',
        icon: Landmark,
        groupId: 'core',
      },
      {
        id: 'camping',
        name: 'Cắm trại & Glamping',
        description: 'Dựng lều, tiệc nướng BBQ ngoài trời, lửa trại',
        icon: Tent,
        groupId: 'core',
      },
    ],
  },
  {
    id: 'transport',
    title: 'Đi lại & Tiện ích thiết yếu',
    subtitle: 'Đi lại, Đỗ xe, Tiện ích thiết yếu',
    items: [
      {
        id: 'public_transport',
        name: 'Xe buýt, Tàu hoả & Phà',
        description: 'Bến xe, ga tàu hoả, bến phà, trạm tàu điện',
        icon: Bus,
        groupId: 'transport',
      },
      {
        id: 'airport',
        name: 'Sân bay & Chuyến bay',
        description: 'Check-in sân bay, đón/tiễn người thân, chuyến bay',
        icon: Plane,
        groupId: 'transport',
      },
      {
        id: 'rental',
        name: 'Thuê xe máy / Ô tô',
        description: 'Dịch vụ thuê xe máy vi vu, thuê ô tô tự lái',
        icon: Key,
        groupId: 'transport',
      },
      {
        id: 'parking',
        name: 'Bãi gửi xe',
        description: 'Bãi đỗ xe máy, ô tô an toàn gần điểm tham quan',
        icon: SquareParking,
        groupId: 'transport',
      },
      {
        id: 'service',
        name: 'Cây ATM & Đổi tiền',
        description: 'Rút tiền mặt, ngân hàng, trạm đổ xăng',
        icon: CreditCard,
        groupId: 'transport',
      },
      {
        id: 'healthcare',
        name: 'Hiệu thuốc & Bệnh viện',
        description: 'Mua thuốc khẩn cấp, sơ cứu, phòng khám',
        icon: HeartPulse,
        groupId: 'transport',
      },
      {
        id: 'amenity',
        name: 'Nhà vệ sinh & Điểm nước',
        description: 'WC công cộng sạch sẽ, trạm nạp nước miễn phí',
        icon: Info,
        groupId: 'transport',
      },
    ],
  },
  {
    id: 'theme',
    title: 'Mua sắm & Khám phá',
    subtitle: 'Mua sắm, Chợ, Sự kiện, Thể thao & Đô thị',
    items: [
      {
        id: 'commercial',
        name: 'Mua sắm, Chợ & Quà lưu niệm',
        description: 'Chợ đêm, chợ truyền thống, trung tâm thương mại, mua đặc sản',
        icon: ShoppingBag,
        groupId: 'theme',
      },
      {
        id: 'religion',
        name: 'Chùa chiền & Nhà thờ',
        description: 'Viếng chùa cầu an, lễ nhà thờ, đền miếu linh thiêng',
        icon: Church,
        groupId: 'theme',
      },
      {
        id: 'adult',
        name: 'Quán Bar, Pub & Nightlife',
        description: 'Nhạc sống acoustic, quẩy bar, pub thư giãn về đêm',
        icon: Wine,
        groupId: 'theme',
      },
      {
        id: 'sport',
        name: 'Thể thao & Vận động',
        description: 'Bơi lội, đánh golf, lặn ngắm san hô, chèo SUP',
        icon: Trophy,
        groupId: 'theme',
      },
      {
        id: 'activity',
        name: 'Sự kiện & Lễ hội',
        description: 'Đi xem concert, lễ hội âm nhạc, workshop cuối tuần',
        icon: Users,
        groupId: 'theme',
      },
      {
        id: 'maritime',
        name: 'Du thuyền & Bến cảng',
        description: 'Tour cano ra đảo, du thuyền ngắm hoàng hôn',
        icon: Ship,
        groupId: 'theme',
      },
      {
        id: 'memorial',
        name: 'Đài tưởng niệm & Lịch sử',
        description: 'Khu di tích tưởng niệm danh nhân, chiến tích xưa',
        icon: Award,
        groupId: 'theme',
      },
      {
        id: 'ski',
        name: 'Trượt tuyết & Cáp treo',
        description: 'Đi cáp treo ngắm cảnh, trượt tuyết mùa đông',
        icon: Snowflake,
        groupId: 'theme',
      },
      {
        id: 'populated_place',
        name: 'Khu phố & Thị trấn',
        description: 'Dạo bộ khu phố cổ, thị trấn, khu trung tâm thành phố',
        icon: Building2,
        groupId: 'theme',
      },
    ],
  },
];

export const ALL_GEOAPIFY_CATEGORIES: GeoapifyCategoryItem[] = GEOAPIFY_CATEGORY_GROUPS.flatMap(
  (group) => group.items
);

export const getCategoryById = (id?: string | null): GeoapifyCategoryItem | undefined => {
  if (!id) return undefined;
  return ALL_GEOAPIFY_CATEGORIES.find((item) => item.id.toLowerCase() === id.toLowerCase());
};

// Preset query strings for Geoapify API
export const GEOAPIFY_CORE_QUERY =
  'catering,tourism,accommodation,beach,entertainment,leisure,natural,national_park,heritage,camping';

export const GEOAPIFY_TRANSPORT_QUERY =
  'public_transport,airport,rental,parking,service,healthcare,amenity';

export const GEOAPIFY_ALL_QUERY =
  'catering,tourism,accommodation,beach,entertainment,leisure,natural,national_park,heritage,camping,public_transport,airport,rental,parking,service,healthcare,amenity,commercial,religion,adult,sport,activity,maritime,memorial,ski,populated_place';
