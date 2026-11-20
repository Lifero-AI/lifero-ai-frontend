/** Format d'erreur stable renvoyé par l'API Lifero (CONTRATS-API.md). */
export type ApiErrorBody = {
  code: string;
  message: string;
  details?: Record<string, string[]> | Record<string, never>;
  request_id?: string | null;
};
