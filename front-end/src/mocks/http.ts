import { HttpResponse } from 'msw';

export const MOCK_TOKEN_PREFIX = 'mock-token-';

export function failure(status: number, detail: string) {
  return HttpResponse.json({ detail }, { status });
}

export function isAuthorized(request: Request): boolean {
  const header = request.headers.get('Authorization') ?? '';
  return header.startsWith(`Bearer ${MOCK_TOKEN_PREFIX}`);
}

export function unauthorized() {
  return HttpResponse.json(
    { detail: 'Not authenticated' },
    { status: 401, headers: { 'WWW-Authenticate': 'Bearer' } },
  );
}
