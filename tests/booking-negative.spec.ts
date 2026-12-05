import type { APIRequestContext } from '@playwright/test';
import { expect, test } from '../fixtures/test';
import { buildBooking } from '../test-data/booking';

// A booking id that does not exist.
const missingId = 999999999;

test.describe('Booking: without permission', () => {
  const noToken = {};
  const invalidToken = { Cookie: 'token=invalid-token' };

  for (const [label, headers] of [
    ['without a token', noToken],
    ['with an invalid token', invalidToken],
  ] as const) {
    test(`should not update a booking ${label}`, async ({ request, bookings }) => {
      const { id, booking } = await bookings.create();

      const response = await request.put(`/booking/${id}`, {
        data: buildBooking({ firstname: 'Hacked' }),
        headers,
      });

      expect(response.status()).toBe(403);
      const saved = await request.get(`/booking/${id}`);
      expect(await saved.json()).toEqual(booking);
    });

    test(`should not partially update a booking ${label}`, async ({ request, bookings }) => {
      const { id, booking } = await bookings.create();

      const response = await request.patch(`/booking/${id}`, { data: { totalprice: 1 }, headers });

      expect(response.status()).toBe(403);
      const saved = await request.get(`/booking/${id}`);
      expect(await saved.json()).toEqual(booking);
    });

    test(`should not delete a booking ${label}`, async ({ request, bookings }) => {
      const { id } = await bookings.create();

      const response = await request.delete(`/booking/${id}`, { headers });

      expect(response.status()).toBe(403);
      const stillThere = await request.get(`/booking/${id}`);
      expect(stillThere.status()).toBe(200);
    });
  }
});

test.describe('Booking: id that does not exist', () => {
  test('should return 404 when getting a booking that does not exist', async ({ request }) => {
    const response = await request.get(`/booking/${missingId}`);

    expect(response.status()).toBe(404);
  });

  test('should return 404 when updating a booking that does not exist', async ({ request, token }) => {
    test.fail(true, 'Known bug: the API answers 405 Method Not Allowed instead of 404 Not Found');

    const response = await request.put(`/booking/${missingId}`, {
      data: buildBooking(),
      headers: { Cookie: `token=${token}` },
    });

    expect(response.status()).toBe(404);
  });

  test('should return 404 when deleting a booking that does not exist', async ({ request, token }) => {
    test.fail(true, 'Known bug: the API answers 405 Method Not Allowed instead of 404 Not Found');

    const response = await request.delete(`/booking/${missingId}`, {
      headers: { Cookie: `token=${token}` },
    });

    expect(response.status()).toBe(404);
  });
});

test.describe('Booking: invalid data', () => {
  // Known bugs: the API does not validate input. It crashes (500) on missing fields
  // and saves wrong values. A well-behaved API answers 400 Bad Request and saves nothing.
  // Each test is marked with test.fail(); if the API is fixed, they will alert us.

  // Sends the data and, if the API saved it anyway, registers it for cleanup.
  async function postBooking(request: APIRequestContext, track: (id: number) => void, data: unknown) {
    const response = await request.post('/booking', { data });
    const body = await response.json().catch(() => null);
    if (body?.bookingid) track(body.bookingid);
    return response;
  }

  for (const field of ['firstname', 'lastname', 'totalprice', 'depositpaid', 'bookingdates'] as const) {
    test(`should reject a booking without ${field}`, async ({ request, bookings }) => {
      test.fail(true, 'Known bug: the API answers 500 Internal Server Error instead of 400 Bad Request');
      const { [field]: _removed, ...data } = buildBooking();

      const response = await postBooking(request, bookings.track, data);

      expect(response.status()).toBe(400);
    });
  }

  const invalidCases = [
    { label: 'a price that is not a number', change: { totalprice: 'abc' } },
    { label: 'a negative price', change: { totalprice: -50 } },
    { label: 'an invalid check-in date', change: { bookingdates: { checkin: 'not-a-date', checkout: '2031-01-05' } } },
    { label: 'a check-out before the check-in', change: { bookingdates: { checkin: '2031-01-10', checkout: '2031-01-05' } } },
  ];

  for (const { label, change } of invalidCases) {
    test(`should reject a booking with ${label}`, async ({ request, bookings }) => {
      test.fail(true, 'Known bug: the API saves invalid data instead of answering 400 Bad Request');

      const response = await postBooking(request, bookings.track, { ...buildBooking(), ...change });

      expect(response.status()).toBe(400);
    });
  }
});
