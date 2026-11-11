export const env = {
  APP_NAME: import.meta.env.VITE_APP_NAME || 'ViGo',
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL || '/api',
  // OAuth may bypass the REST proxy so the callback and popup have the same origin.
  GOOGLE_AUTH_BASE_URL: import.meta.env.VITE_GOOGLE_AUTH_BASE_URL || import.meta.env.VITE_API_BASE_URL || '/api',
  GOOGLE_MAPS_KEY: import.meta.env.VITE_GOOGLE_MAPS_KEY || '',
  ENABLE_MOCK: import.meta.env.VITE_ENABLE_MOCK === 'true',
  IS_DEV: import.meta.env.DEV,
} as const;
