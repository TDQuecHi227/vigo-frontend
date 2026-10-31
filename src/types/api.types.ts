export interface ApiResponse<T> {
  success: boolean;
  code?: string | null;
  message: string;
  data: T;
}

export interface PageMetadata {
  size: number;
  number: number;
  totalElements: number;
  totalPages: number;
}

export interface PagedResponse<T> {
  content: T[];
  page: PageMetadata;
}

export interface ApiError {
  success: false;
  code?: string;
  message: string;
  errors?: Record<string, string>;
}

