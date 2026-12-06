export interface TemplateActivity {
  title: string;
  order: number;
  startTime: string;
  endTime: string;
  note: string | null;
  placeId: string | null;
}
export interface TemplateDay { dayNumber: number; activities: TemplateActivity[] }
export interface ItineraryTemplate {
  id: string;
  name: string;
  description: string;
  destination: string;
  durationDays: number;
  estimatedBudget: number;
  tags: string[];
  days: TemplateDay[];
  status: 'DRAFT' | 'PUBLISHED';
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}
export interface TemplateSearchParams {
  destination?: string;
  minDays?: number;
  maxDays?: number;
  minBudget?: number;
  maxBudget?: number;
  activity?: string;
  tag?: string;
  page: number;
  size: number;
}
export interface TemplateRecommendationParams { destination?: string; days?: number; budget?: number; size?: number }
export interface CopyTemplateRequest { name: string; startDate: string; estimatedBudget?: number }
export interface TemplateFilterValues {
  destination: string; minDays: string; maxDays: string; minBudget: string; maxBudget: string; activity: string; tag: string;
}
