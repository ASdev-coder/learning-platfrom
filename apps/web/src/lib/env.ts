const DEFAULT_API_URL = 'http://localhost:3000';

/** Api base URL without a trailing slash (from `VITE_API_URL`). */
export const API_URL = (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');
