export function formatCategoryLabel(categories?: string[]): string {
  if (!categories || categories.length === 0) return 'Địa điểm tham quan';
  const first = categories[0];
  if (first.startsWith('catering.restaurant')) return 'Nhà hàng & Quán ăn';
  if (first.startsWith('catering.cafe')) return 'Quán cà phê & Đồ uống';
  if (first.startsWith('catering.fast_food')) return 'Ăn nhanh';
  if (first.startsWith('catering')) return 'Ẩm thực';
  if (first.startsWith('tourism.sights') || first.startsWith('tourism.attraction')) {
    return 'Điểm tham quan & Check-in';
  }
  if (first.startsWith('tourism')) return 'Du lịch & Khám phá';
  if (first.startsWith('entertainment.museum')) return 'Bảo tàng & Văn hóa';
  if (first.startsWith('entertainment')) return 'Vui chơi & Giải trí';
  if (first.startsWith('accommodation')) return 'Khách sạn & Lưu trú';
  if (first.startsWith('commercial')) return 'Mua sắm & Tiện ích';
  if (first.startsWith('natural') || first.startsWith('beach')) return 'Thiên nhiên & Bãi biển';
  return 'Địa điểm du lịch';
}

export function getCategoryIconType(categories?: string[]): 'dining' | 'landmark' | 'map' {
  if (!categories || categories.length === 0) return 'map';
  const first = categories[0];
  if (first.startsWith('catering')) return 'dining';
  if (
    first.startsWith('tourism') ||
    first.startsWith('entertainment.museum') ||
    first.startsWith('heritage')
  ) {
    return 'landmark';
  }
  return 'map';
}

export function getCategoryImage(categories?: string[]): string {
  const icon = getCategoryIconType(categories);
  if (icon === 'dining') {
    return 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=400&q=80';
  }
  if (icon === 'landmark') {
    return 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=400&q=80';
  }
  return 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=400&q=80';
}
