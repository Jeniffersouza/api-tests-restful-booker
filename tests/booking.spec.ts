import { expect, test } from '../fixtures/test';
import { buildBooking } from '../test-data/booking';

test.describe('Booking', () => {
  // Bookings created by a test are deleted after it, so tests never share data.
  const createdIds: number[] = [];

  test.afterEach(async ({ request, token }) => {
    for (const id of createdIds) {
      const response = await request.delete(`/booking/${id}`, { headers: { Cookie: `token=${token}` } });
      expect(response.ok(), `cleanup: delete booking ${id}`).toBeTruthy();
    }
    createdIds.length = 0;
  });

  test('should create a booking', async ({ request }) => {
    const booking = buildBooking();

    const response = await request.post('/booking', { data: booking });

    // The API answers 200 OK here; 201 Created would be the usual code (see docs/bug-reports).
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    createdIds.push(body.bookingid);

    expect(typeof body.bookingid).toBe('number');
    expect(body.booking).toEqual(booking);
  });
});
