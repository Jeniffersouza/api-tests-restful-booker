import { expect, test } from '@playwright/test';

test.describe('Health check', () => {
  test('should respond to the health check', async ({ request }) => {
    const response = await request.get('/ping');

    // The API docs promise 201 Created here (a plain 200 OK would be more usual).
    expect(response.status()).toBe(201);
  });
});
