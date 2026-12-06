import type { FoodSuggestionItem } from '../types/planner.types';
import { getCategoryById } from '../constants/activityCategories';

export function getFoodSuggestionKey(
  itemId: string,
  suggestion: FoodSuggestionItem
): string {
  return `${itemId}:${suggestion.placeId || suggestion.externalPlaceId || suggestion.name}`;
}

function normalizeCategories(categories?: string[]): string[] {
  return (categories || []).map((c) => c.trim().toLowerCase()).filter(Boolean);
}

function hasAnyToken(cats: string[], tokens: string[]): boolean {
  return cats.some((c) => tokens.some((t) => c === t || c.includes(t)));
}

export function formatCategoryLabel(categories?: string[]): string {
  const cats = normalizeCategories(categories);
  if (cats.length === 0) return 'Địa điểm tham quan';

  const vigoCategory = getCategoryById(cats[0]);
  if (vigoCategory) return vigoCategory.name;

  if (hasAnyToken(cats, ['cafe', 'coffee', 'bakery'])) return 'Quán cà phê & Đồ uống';
  if (hasAnyToken(cats, ['restaurant', 'food', 'meal_takeaway', 'meal_delivery', 'bar'])) {
    return 'Nhà hàng & Quán ăn';
  }
  if (hasAnyToken(cats, ['lodging', 'hotel', 'resort', 'homestay'])) {
    return 'Khách sạn & Lưu trú';
  }
  if (hasAnyToken(cats, ['museum', 'art_gallery'])) return 'Bảo tàng & Văn hóa';
  if (hasAnyToken(cats, ['amusement_park', 'movie_theater', 'night_club', 'aquarium', 'zoo'])) {
    return 'Vui chơi & Giải trí';
  }
  if (hasAnyToken(cats, ['shopping_mall', 'store', 'supermarket', 'market'])) {
    return 'Mua sắm & Chợ';
  }
  if (hasAnyToken(cats, ['airport', 'bus_station', 'train_station', 'transit_station', 'parking'])) {
    return 'Di chuyển & Tiện ích';
  }
  if (hasAnyToken(cats, ['natural_feature', 'park', 'beach'])) {
    return 'Thiên nhiên & Cảnh đẹp';
  }
  if (hasAnyToken(cats, ['tourist_attraction', 'point_of_interest', 'landmark', 'place_of_worship'])) {
    return 'Điểm tham quan & Check-in';
  }
  return 'Địa điểm du lịch';
}

export function getCategoryIconType(categories?: string[]): 'dining' | 'landmark' | 'map' {
  const cats = normalizeCategories(categories);
  if (cats.length === 0) return 'map';

  if (
    hasAnyToken(cats, ['food', 'restaurant', 'cafe', 'coffee', 'bakery', 'bar', 'meal_takeaway'])
  ) {
    return 'dining';
  }
  if (
    hasAnyToken(cats, [
      'sightseeing',
      'tourist_attraction',
      'point_of_interest',
      'museum',
      'park',
      'natural_feature',
      'landmark',
      'place_of_worship',
    ])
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
