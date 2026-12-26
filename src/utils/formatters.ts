import { format, differenceInCalendarDays, parseISO } from 'date-fns';
import { vi } from 'date-fns/locale';

export function formatVND(amount: number | null | undefined): string {
  if (amount == null || isNaN(amount)) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return '';
  try {
    const d = typeof dateString === 'string' ? parseISO(dateString) : dateString;
    return format(d, 'dd/MM/yyyy', { locale: vi });
  } catch {
    return dateString;
  }
}

export function formatDateRange(
  startStr: string | null | undefined,
  endStr: string | null | undefined
): string {
  if (!startStr) return '';
  const formattedStart = formatDate(startStr);
  if (!endStr) return formattedStart;
  const formattedEnd = formatDate(endStr);
  return `${formattedStart} – ${formattedEnd}`;
}

export function formatDaysCount(startStr: string, endStr: string): string {
  try {
    const start = parseISO(startStr);
    const end = parseISO(endStr);
    const days = differenceInCalendarDays(end, start) + 1;
    if (days <= 1) return '1 ngày';
    const nights = Math.max(0, days - 1);
    return `${days} ngày ${nights} đêm`;
  } catch {
    return '';
  }
}

export function getTripDurationDays(startStr?: string, endStr?: string): number {
  if (!startStr) return 1;
  try {
    const start = parseISO(startStr);
    const end = endStr ? parseISO(endStr) : start;
    return Math.max(1, differenceInCalendarDays(end, start) + 1);
  } catch {
    return 1;
  }
}

export function getTripDateBadges(startStr?: string, endStr?: string): {
  dayNum: string;
  monthLabel: string;
  totalDays: number;
} {
  if (!startStr) return { dayNum: '--', monthLabel: 'Ngày', totalDays: 1 };
  try {
    const start = parseISO(startStr);
    const dayNum = format(start, 'dd', { locale: vi });
    const monthLabel = `Th${format(start, 'M', { locale: vi })}`;
    return {
      dayNum,
      monthLabel,
      totalDays: getTripDurationDays(startStr, endStr),
    };
  } catch {
    return { dayNum: '--', monthLabel: 'Ngày', totalDays: 1 };
  }
}

