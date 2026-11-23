/**
 * Formats an itinerary day date into Vietnamese day-of-week format.
 * Example: "Thứ năm, 15/10"
 */
export const formatDayDisplay = (dateStr?: string, fallbackDayNumber?: number): string => {
  if (dateStr) {
    let d: Date;
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [year, month, day] = dateStr.split('-').map(Number);
      d = new Date(year, month - 1, day);
    } else {
      d = new Date(dateStr);
    }

    if (!isNaN(d.getTime())) {
      const weekdays = [
        'Chủ nhật',
        'Thứ hai',
        'Thứ ba',
        'Thứ tư',
        'Thứ năm',
        'Thứ sáu',
        'Thứ bảy',
      ];
      const weekday = weekdays[d.getDay()];
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      return `${weekday}, ${day}/${month}`;
    }
  }

  return fallbackDayNumber ? `Ngày ${fallbackDayNumber}` : 'Ngày 1';
};

/**
 * Formats a date range into short format like "15/10–18/10"
 */
export const formatTripDateRangeShort = (
  startStr?: string,
  endStr?: string,
  days?: Array<{ date: string }>
): string => {
  const getDayMonth = (str?: string) => {
    if (!str) return '';
    try {
      let d: Date;
      if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
        const [year, month, day] = str.split('-').map(Number);
        d = new Date(year, month - 1, day);
      } else {
        d = new Date(str);
      }
      if (isNaN(d.getTime())) return '';
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      return `${day}/${month}`;
    } catch {
      return '';
    }
  };

  const start = getDayMonth(startStr) || (days && days.length > 0 ? getDayMonth(days[0].date) : '');
  const end =
    getDayMonth(endStr) ||
    (days && days.length > 0 ? getDayMonth(days[days.length - 1].date) : '');

  if (start && end) return `${start}–${end}`;
  if (start) return start;
  return '15/10–18/10';
};

/**
 * Formats VND cost like "140.000đ"
 */
export const formatCostVND = (amount?: number): string => {
  if (amount == null || isNaN(amount) || amount <= 0) return '';
  return new Intl.NumberFormat('vi-VN').format(amount) + 'đ';
};

/**
 * Infers a human-friendly session/activity category from title or start time
 */
export const inferCategory = (startTime?: string, title?: string): string => {
  const t = (title || '').toLowerCase();
  if (
    t.includes('ăn sáng') ||
    t.includes('bún') ||
    t.includes('phở') ||
    t.includes('bánh mì') ||
    t.includes('cafe') ||
    t.includes('cà phê')
  ) {
    return 'Ăn sáng';
  }
  if (
    t.includes('bảo tàng') ||
    t.includes('check-in') ||
    t.includes('tham quan') ||
    t.includes('cầu rồng') ||
    t.includes('chùa') ||
    t.includes('di tích') ||
    t.includes('bãi biển') ||
    t.includes('bán đảo')
  ) {
    return 'Tham quan & Check-in';
  }
  if (t.includes('ăn trưa') || t.includes('cơm') || t.includes('lẩu')) {
    return 'Ăn trưa & Nghỉ ngơi';
  }
  if (t.includes('ăn tối') || t.includes('chợ đêm') || t.includes('du thuyền') || t.includes('dạo')) {
    return 'Ăn tối & Dạo phố';
  }

  // Infer from start time
  if (startTime) {
    const hour = parseInt(startTime.split(':')[0], 10) || 9;
    if (hour >= 6 && hour < 10) return 'Ăn sáng';
    if (hour >= 10 && hour < 12) return 'Tham quan & Check-in';
    if (hour >= 12 && hour < 14) return 'Ăn trưa & Nghỉ ngơi';
    if (hour >= 14 && hour < 18) return 'Tham quan & Check-in';
    if (hour >= 18) return 'Ăn tối & Nghỉ ngơi';
  }

  return 'Tham quan & Check-in';
};

/**
 * Returns a high-quality travel/food fallback image if place does not have one
 */
export const getFallbackImage = (title?: string, category?: string): string => {
  const t = `${title || ''} ${category || ''}`.toLowerCase();
  if (
    t.includes('ăn') ||
    t.includes('bún') ||
    t.includes('phở') ||
    t.includes('cơm') ||
    t.includes('ẩm thực') ||
    t.includes('chả cá')
  ) {
    return 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=400&q=80';
  }
  if (
    t.includes('bảo tàng') ||
    t.includes('chùa') ||
    t.includes('di tích') ||
    t.includes('lịch sử') ||
    t.includes('chăm')
  ) {
    return 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=400&q=80';
  }
  if (t.includes('biển') || t.includes('đảo') || t.includes('bãi') || t.includes('sơn trà')) {
    return 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=400&q=80';
  }
  if (t.includes('cafe') || t.includes('cà phê') || t.includes('trà')) {
    return 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=400&q=80';
  }
  return 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=400&q=80';
};
