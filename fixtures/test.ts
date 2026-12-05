import { test as base, expect } from '@playwright/test';
import { requiredEnv } from './env';

type Fixtures = {
  token: string;
};

// Extends Playwright's test with a ready-to-use auth token.
// Restful Booker expects it in a cookie: { headers: { Cookie: `token=${token}` } }
export const test = base.extend<Fixtures>({
  token: async ({ request }, use) => {
    const response = await request.post('/auth', {
      data: {
        username: requiredEnv('BOOKER_USERNAME'),
        password: requiredEnv('BOOKER_PASSWORD'),
      },
    });
    expect(response.status(), 'POST /auth should succeed').toBe(200);

    const { token } = await response.json();
    expect(token, 'POST /auth should return a token').toBeTruthy();

    await use(token);
  },
});

export { expect };
