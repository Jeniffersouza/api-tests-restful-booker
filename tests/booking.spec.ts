import type { APIRequestContext } from '@playwright/test';
import { expect, test } from '../fixtures/test';
import { type Booking, buildBooking } from '../test-data/booking';

test.describe('Booking', () => {
  // Bookings created by a test are deleted after it, so tests never share data.
  const createdIds: number[] = [];

  // Setup helper: creates a booking through the API and registers it for cleanup.
  async function createBooking(request: APIRequestContext, booking: Booking = buildBooking()) {
    const response = await request.post('/booking', { data: booking });
    expect(response.ok(), 'setup: create booking').toBeTruthy();
    const { bookingid } = await response.json();
    createdIds.push(bookingid);
    return { id: bookingid as number, booking };
  }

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

  test('should get a booking by id', async ({ request }) => {
    const { id, booking } = await createBooking(request);

    const response = await request.get(`/booking/${id}`);

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual(booking);
  });

  test('should update a booking', async ({ request, token }) => {
    const { id, booking } = await createBooking(request);
    const changes = buildBooking({
      firstname: 'Updated',
      lastname: booking.lastname,
      totalprice: 250,
      depositpaid: !booking.depositpaid,
      bookingdates: { checkin: '2031-02-01', checkout: '2031-02-03' },
      additionalneeds: 'Late checkout',
    });

    const response = await request.put(`/booking/${id}`, {
      data: changes,
      headers: { Cookie: `token=${token}` },
    });

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual(changes);

    // The response could say "ok" without saving: read it back to be sure.
    const saved = await request.get(`/booking/${id}`);
    expect(await saved.json()).toEqual(changes);
  });

  test('should partially update a booking', async ({ request, token }) => {
    const { id, booking } = await createBooking(request);

    const response = await request.patch(`/booking/${id}`, {
      data: { totalprice: 999 },
      headers: { Cookie: `token=${token}` },
    });

    expect(response.status()).toBe(200);
    // Only the price changes; every other field must stay the same.
    const expected = { ...booking, totalprice: 999 };
    expect(await response.json()).toEqual(expected);

    const saved = await request.get(`/booking/${id}`);
    expect(await saved.json()).toEqual(expected);
  });

  test('should delete a booking', async ({ request, token }) => {
    const { id } = await createBooking(request);

    const response = await request.delete(`/booking/${id}`, {
      headers: { Cookie: `token=${token}` },
    });

    // The API answers 201 Created here; 200 or 204 would be the usual code (see docs/bug-reports).
    expect(response.ok()).toBeTruthy();
    const deleted = await request.get(`/booking/${id}`);
    expect(deleted.status()).toBe(404);

    // Already deleted: take it off the cleanup list.
    createdIds.splice(createdIds.indexOf(id), 1);
  });

  test.describe('Filters', () => {
    // GET /booking returns only ids, e.g. [{ bookingid: 1 }], so we compare ids.
    async function findIds(request: APIRequestContext, query: Record<string, string>) {
      const response = await request.get('/booking', { params: query });
      expect(response.status()).toBe(200);
      const list: { bookingid: number }[] = await response.json();
      return list.map((item) => item.bookingid);
    }

    const dates = { checkin: '2031-06-10', checkout: '2031-06-15' };

    test('should filter bookings by name', async ({ request }) => {
      const { id, booking } = await createBooking(request);

      const ids = await findIds(request, { firstname: booking.firstname, lastname: booking.lastname });

      expect(ids).toEqual([id]);
    });

    test('should return no bookings when the name does not match', async ({ request }) => {
      const ids = await findIds(request, { lastname: `NoSuchName-${Date.now()}` });

      expect(ids).toEqual([]);
    });

    test('should filter bookings by check-in date', async ({ request }) => {
      const { id } = await createBooking(request, buildBooking({ bookingdates: dates }));

      const ids = await findIds(request, { checkin: '2031-06-09' });

      expect(ids).toContain(id);
    });

    // Known bugs: the API docs say both filters return dates "greater than or equal to".
    // test.fail() marks them as expected failures; if the API is fixed, they will alert us.
    test('should include bookings that check in on the filter date', async ({ request }) => {
      test.fail(true, 'Known bug: checkin filter uses "greater than" instead of "greater than or equal"');
      const { id } = await createBooking(request, buildBooking({ bookingdates: dates }));

      const ids = await findIds(request, { checkin: dates.checkin });

      expect(ids).toContain(id);
    });

    test('should filter bookings by check-out date', async ({ request }) => {
      test.fail(true, 'Known bug: checkout filter is inverted (behaves like "less than or equal")');
      const { id } = await createBooking(request, buildBooking({ bookingdates: dates }));

      const before = await findIds(request, { checkout: '2031-06-14' });
      const after = await findIds(request, { checkout: '2031-06-16' });

      expect(before).toContain(id);
      expect(after).not.toContain(id);
    });
  });
});
