export const env = {
  APP_NAME: import.meta.env.VITE_APP_NAME || 'ViGo',
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL || '/api',
  GOOGLE_AUTH_BASE_URL:
    import.meta.env.VITE_GOOGLE_AUTH_BASE_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    '/api',
  GEOAPIFY_API_KEY: import.meta.env.VITE_GEOAPIFY_API_KEY || '',
  GOOGLE_MAPS_KEY: import.meta.env.VITE_GOOGLE_MAPS_KEY || '',
  ENABLE_MOCK: import.meta.env.VITE_ENABLE_MOCK === 'true',
  IS_DEV: import.meta.env.DEV,
} as const;
