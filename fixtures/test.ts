import { test as base, expect } from '@playwright/test';
import { type Booking, buildBooking } from '../test-data/booking';
import { requiredEnv } from './env';

type Bookings = {
  /** Creates a booking through the API and deletes it after the test. */
  create(booking?: Booking): Promise<{ id: number; booking: Booking }>;
  /** Registers a booking the test created by itself, so it is deleted after the test. */
  track(id: number): void;
  /** Removes a booking from cleanup (for example, when the test already deleted it). */
  untrack(id: number): void;
};

type Fixtures = {
  token: string;
  bookings: Bookings;
};

export const test = base.extend<Fixtures>({
  // A ready-to-use auth token.
  // Restful Booker expects it in a cookie: { headers: { Cookie: `token=${token}` } }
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

  // Creates bookings for a test and deletes them afterwards, so tests never share data.
  bookings: async ({ request, token }, use) => {
    const ids = new Set<number>();

    await use({
      async create(booking = buildBooking()) {
        const response = await request.post('/booking', { data: booking });
        expect(response.ok(), 'setup: create booking').toBeTruthy();
        const { bookingid } = await response.json();
        ids.add(bookingid);
        return { id: bookingid, booking };
      },
      track: (id) => ids.add(id),
      untrack: (id) => ids.delete(id),
    });

    for (const id of ids) {
      const response = await request.delete(`/booking/${id}`, { headers: { Cookie: `token=${token}` } });
      expect(response.ok(), `cleanup: delete booking ${id}`).toBeTruthy();
    }
  },
});

export { expect };
