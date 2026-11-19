// Variables VITE_* : publiques une fois compilées. Aucun secret ici.
export const config = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api/v1',
  developerApiBaseUrl: import.meta.env.VITE_DEVELOPER_API_BASE_URL ?? 'http://localhost:8080/v1',
} as const;
