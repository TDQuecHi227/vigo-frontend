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
