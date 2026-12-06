import type { TemplateFilterValues, TemplateSearchParams } from '../types/template.types';

export const filterNames = ['destination', 'minDays', 'maxDays', 'minBudget', 'maxBudget', 'activity', 'tag'] as const;
export function readFilterValues(params: URLSearchParams): TemplateFilterValues {
  return Object.fromEntries(filterNames.map((key) => [key, params.get(key) || ''])) as unknown as TemplateFilterValues;
}
export function validateFilters(values: TemplateFilterValues): string | null {
  for (const key of ['minDays', 'maxDays'] as const) {
    const value = values[key].trim();
    if (value && (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 60)) return 'Số ngày phải là số nguyên từ 1 đến 60.';
  }
  for (const key of ['minBudget', 'maxBudget'] as const) {
    const value = values[key].trim();
    if (value && (!/^\d+(?:\.\d+)?$/.test(value) || !Number.isFinite(Number(value)) || Number(value) > Number.MAX_SAFE_INTEGER)) return 'Ngân sách phải là số không âm hợp lệ.';
  }
  if (values.minDays.trim() && values.maxDays.trim() && Number(values.minDays) > Number(values.maxDays)) return 'Số ngày tối đa phải lớn hơn hoặc bằng số ngày tối thiểu.';
  if (values.minBudget.trim() && values.maxBudget.trim() && Number(values.minBudget) > Number(values.maxBudget)) return 'Ngân sách tối đa phải lớn hơn hoặc bằng ngân sách tối thiểu.';
  if (values.destination.trim().length > 160 || values.activity.trim().length > 200 || values.tag.trim().length > 40) return 'Từ khóa lọc quá dài. Vui lòng rút ngắn nội dung.';
  return null;
}
export function filterSearchParams(values: TemplateFilterValues) {
  const params = new URLSearchParams();
  filterNames.forEach((key) => { if (values[key].trim()) params.set(key, values[key].trim()); });
  return params;
}
export function parseTemplateSearch(params: URLSearchParams): { values: TemplateFilterValues; request: TemplateSearchParams; error: string | null } {
  const values = readFilterValues(params);
  const page = params.get('page') || '0';
  const error = validateFilters(values) || (!/^\d+$/.test(page) || Number(page) > 2_147_483_647 ? 'Trang tìm kiếm không hợp lệ. Hãy đặt lại bộ lọc.' : null);
  const request: TemplateSearchParams = { page: Number(page), size: 12 };
  for (const key of ['destination', 'activity', 'tag'] as const) if (values[key].trim()) request[key] = values[key].trim();
  for (const key of ['minDays', 'maxDays', 'minBudget', 'maxBudget'] as const) if (values[key].trim()) request[key] = Number(values[key]);
  return { values, request, error };
}
