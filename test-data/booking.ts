export type Booking = {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: {
    checkin: string;
    checkout: string;
  };
  additionalneeds?: string;
};

// Builds valid booking data. Pass only the fields a test wants to change.
// The unique last name makes each booking easy to tell apart.
export function buildBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    firstname: 'Jane',
    lastname: `Doe-${Date.now()}`,
    totalprice: 150,
    depositpaid: true,
    bookingdates: {
      checkin: '2027-03-01',
      checkout: '2027-03-05',
    },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}
