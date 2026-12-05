import { expect, test } from '@playwright/test';
import { requiredEnv } from '../fixtures/env';

test.describe('Auth', () => {
  test('should create a token with valid credentials', async ({ request }) => {
    const response = await request.post('/auth', {
      data: {
        username: requiredEnv('BOOKER_USERNAME'),
        password: requiredEnv('BOOKER_PASSWORD'),
      },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(typeof body.token).toBe('string');
    expect(body.token.length).toBeGreaterThan(0);
  });

  test('should not create a token with invalid credentials', async ({ request }) => {
    const response = await request.post('/auth', {
      data: {
        username: requiredEnv('BOOKER_USERNAME'),
        password: 'wrong-password',
      },
    });

    // The API answers 200 OK here instead of 401 Unauthorized (see docs/bug-reports).
    // So the test checks what matters: no token, and the reason is given.
    const body = await response.json();
    expect(body.token).toBeUndefined();
    expect(body.reason).toBe('Bad credentials');
  });
});
