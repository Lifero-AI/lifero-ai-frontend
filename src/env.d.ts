/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL de l'API publique, ex. http://localhost:8080/api/v1 */
  readonly VITE_API_BASE_URL?: string;
  /** URL de l'API développeurs compatible OpenAI, ex. http://localhost:8080/v1 */
  readonly VITE_DEVELOPER_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
