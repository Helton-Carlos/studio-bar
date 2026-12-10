import { http, HttpResponse } from 'msw';
import type { ApiUser } from '@/types/api';
import { mockDb } from '@mocks/db';
import {
  failure,
  isAuthorized,
  MOCK_TOKEN_PREFIX,
  unauthorized,
} from '@mocks/http';

const MIN_PASSWORD_LENGTH = 8;

export const authHandlers = [
  http.post('/api/auth/register', async ({ request }) => {
    const body = (await request.json()) as { email?: string; password?: string };
    const email = body.email?.trim().toLowerCase() ?? '';

    if (!email.includes('@') || (body.password ?? '').length < MIN_PASSWORD_LENGTH) {
      return failure(422, 'Invalid registration data');
    }
    if (mockDb.accounts.has(email)) {
      return failure(409, 'Email already registered');
    }

    const user: ApiUser = {
      id: `user-${Date.now()}`,
      email,
      createdAt: new Date().toISOString(),
    };
    mockDb.accounts.set(email, { user, password: body.password as string });
    return HttpResponse.json(user, { status: 201 });
  }),

  http.post('/api/auth/login', async ({ request }) => {
    const form = new URLSearchParams(await request.text());
    const email = (form.get('username') ?? '').trim().toLowerCase();
    const account = mockDb.accounts.get(email);

    if (!account || account.password !== form.get('password')) {
      return failure(401, 'Incorrect email or password');
    }
    return HttpResponse.json({
      access_token: `${MOCK_TOKEN_PREFIX}${account.user.id}`,
      token_type: 'bearer',
    });
  }),

  http.get('/api/auth/me', ({ request }) => {
    if (!isAuthorized(request)) return unauthorized();

    const userId = (request.headers.get('Authorization') ?? '').replace(
      `Bearer ${MOCK_TOKEN_PREFIX}`,
      '',
    );
    const account = Array.from(mockDb.accounts.values()).find(
      (item) => item.user.id === userId,
    );
    return account ? HttpResponse.json(account.user) : unauthorized();
  }),
];
