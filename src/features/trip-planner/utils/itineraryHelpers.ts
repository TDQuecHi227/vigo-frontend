import type { ResolvedPlaceResponse } from '@/features/place/types/place.types';
import type { ExpenseCategory } from '@/features/finance/types/finance.types';
import { ACTIVITY_CATEGORIES } from '../constants/activityCategories';
import type { FoodSuggestionItem, ItineraryItemResponse } from '../types/planner.types';

export const isValidHhMm = (val?: string): val is string =>
  Boolean(val && /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(val));

export const toMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const formatMinutes = (totalMinutes: number): string => {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(normalized / 60)).padStart(2, '0')}:${String(normalized % 60).padStart(2, '0')}`;
};

export const recalculateReorderedTimes = (
  oldOrdered: ItineraryItemResponse[],
  newOrdered: ItineraryItemResponse[]
): ItineraryItemResponse[] => {
  const oldFixed = oldOrdered.filter(
    (it) => !it.flexible && isValidHhMm(it.startTime) && isValidHhMm(it.endTime)
  );
  const newFixed = newOrdered.filter(
    (it) => !it.flexible && isValidHhMm(it.startTime) && isValidHhMm(it.endTime)
  );
  if (oldFixed.length < 2 || oldFixed.length !== newFixed.length) {
    return newOrdered;
  }

  const origStarts = oldFixed.map((it) => it.startTime!);
  const origEnds = oldFixed.map((it) => it.endTime!);
  const oldStartMins = origStarts.map(toMinutes);
  const oldEndMins = origEnds.map((endStr, i) => {
    const e = toMinutes(endStr);
    return e > oldStartMins[i] ? e : e + 1440;
  });

  const gaps = oldFixed
    .slice(0, -1)
    .map((_, i) => Math.max(0, oldStartMins[i + 1] - oldEndMins[i]));

  const computedStarts: string[] = [];
  const computedEnds: string[] = [];
  let useFallback = false;
  let cursor = oldStartMins[0];

  for (let i = 0; i < newFixed.length; i++) {
    const s = toMinutes(newFixed[i].startTime!);
    const e = toMinutes(newFixed[i].endTime!);
    const duration = e > s ? e - s : e + 1440 - s;
    if (cursor >= 1440) {
      useFallback = true;
      break;
    }
    const newEnd = cursor + duration;
    computedStarts.push(formatMinutes(cursor));
    computedEnds.push(formatMinutes(newEnd % 1440));
    if (i < gaps.length) {
      cursor = newEnd + gaps[i];
    }
  }

  const timeById = new Map<string, { startTime: string; endTime: string }>();
  newFixed.forEach((it, i) => {
    timeById.set(it.id, {
      startTime: useFallback ? origStarts[i] : computedStarts[i],
      endTime: useFallback ? origEnds[i] : computedEnds[i],
    });
  });

  return newOrdered.map((it) => {
    const nextTimes = timeById.get(it.id);
    return nextTimes ? { ...it, ...nextTimes } : it;
  });
};

export function mapItemCategoryToExpense(category?: string): ExpenseCategory {
  const c = (category || '').toLowerCase();
  if (/food|restaurant|cafe|coffee|eat|dining|ăn/.test(c)) return 'FOOD';
  if (/hotel|lodg|stay|accommodation|resort|homestay/.test(c)) return 'HOTEL';
  if (/transport|car|taxi|bus|train|flight|grab/.test(c)) return 'TRANSPORT';
  if (/ticket|attraction|tour|museum/.test(c)) return 'TICKETS';
  if (/shop|market|mall/.test(c)) return 'SHOPPING';
  return 'OTHER';
}

export function extractCategoryFromNote(note?: string): string | undefined {
  if (!note) return undefined;
  const match = note.match(/Danh mục:\s*([^\n\r•]+)/i);
  if (!match) return undefined;
  const raw = match[1].trim();
  const found = ACTIVITY_CATEGORIES.find(
    (c) =>
      c.id.toLowerCase() === raw.toLowerCase() ||
      c.name.toLowerCase() === raw.toLowerCase()
  );
  return found ? found.id : raw;
}

export function toResolvedPlaceFromSuggestion(
  suggestion: FoodSuggestionItem,
  fallbackId: string
): ResolvedPlaceResponse {
  return {
    id: suggestion.placeId || fallbackId,
    externalPlaceId: suggestion.externalPlaceId || suggestion.placeId || fallbackId,
    provider:
      suggestion.provider === 'VIGO_CURATED' || suggestion.provider === 'GOONG'
        ? suggestion.provider
        : undefined,
    name: suggestion.name,
    address: suggestion.address || undefined,
    latitude: suggestion.latitude ?? null,
    longitude: suggestion.longitude ?? null,
    categories: suggestion.categories || ['FOOD'],
    priceLevel: suggestion.priceLevel ?? null,
    rating: suggestion.rating ?? null,
    imageUrl: suggestion.imageUrl ?? null,
    description: suggestion.description ?? null,
    mealSlots: suggestion.mealSlots,
    specialties: suggestion.specialties,
    isCuratedLocal: suggestion.isCuratedLocal,
  };
}
