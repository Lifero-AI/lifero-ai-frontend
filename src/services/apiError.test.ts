import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { describe, expect, it } from 'vitest';
import { ApiError, toApiError } from './apiError';

const config = { headers: {} } as InternalAxiosRequestConfig;

function axiosError(status: number | null, data?: unknown, headers: Record<string, string> = {}, code = 'ERR_BAD_REQUEST') {
  const response =
    status === null
      ? undefined
      : ({ status, data, headers, statusText: '', config } as AxiosResponse);
  return new AxiosError('boom', code, config, null, response);
}

describe('toApiError', () => {
  it('reads the stable API error body', () => {
    const error = toApiError(
      axiosError(422, {
        code: 'validation_error',
        message: 'Les données fournies sont invalides.',
        details: { email: ['Le champ email est obligatoire.'] },
        request_id: 'req-12345678',
      }),
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(422);
    expect(error.code).toBe('validation_error');
    expect(error.details.email).toEqual(['Le champ email est obligatoire.']);
    expect(error.requestId).toBe('req-12345678');
  });

  it('falls back to the X-Request-Id header when the body has none', () => {
    const error = toApiError(
      axiosError(404, { code: 'not_found', message: 'Ressource introuvable.' }, { 'x-request-id': 'hdr-12345678' }),
    );

    expect(error.requestId).toBe('hdr-12345678');
  });

  it('does not trust a response that is not in the API format', () => {
    const error = toApiError(axiosError(502, '<html>Bad gateway</html>'));

    expect(error.code).toBe('unexpected_response');
    expect(error.status).toBe(502);
    expect(error.message).not.toContain('html');
  });

  it('reports a timeout', () => {
    const error = toApiError(axiosError(null, undefined, {}, 'ECONNABORTED'));

    expect(error.code).toBe('timeout');
    expect(error.status).toBeNull();
  });

  it('reports a network failure', () => {
    const error = toApiError(axiosError(null, undefined, {}, 'ERR_NETWORK'));

    expect(error.code).toBe('network_error');
  });

  it('wraps unknown errors and leaves ApiError untouched', () => {
    expect(toApiError(new Error('x')).code).toBe('unknown_error');

    const existing = new ApiError({ message: 'm', code: 'c', status: 400 });
    expect(toApiError(existing)).toBe(existing);
  });
});
