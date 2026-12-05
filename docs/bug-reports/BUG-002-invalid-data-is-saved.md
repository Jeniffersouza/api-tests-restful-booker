# BUG-002: Invalid booking data is saved without validation

| Field | Value |
| --- | --- |
| **Severity** | Critical: corrupted bookings are stored (no price, impossible dates) |
| **Priority** | High |
| **Status** | Open |
| **Endpoint** | `POST /booking` (also accepted by `PUT` and `PATCH`) |
| **Environment** | https://restful-booker.herokuapp.com |
| **Found on** | 2026-12-05 · reproduced 3 of 3 on 2026-12-06 |
| **Automated tests** | `should reject a booking with ...` in [`tests/booking-negative.spec.ts`](../../tests/booking-negative.spec.ts) (marked `test.fail`) |

## Summary

The API does not validate the values of a booking. Wrong types, negative prices, invalid dates and impossible date ranges are all saved with **200 OK**. Some values are silently changed into something else.

## Steps to reproduce

Send a booking with a price that is not a number:

```http
POST /booking
Content-Type: application/json

{
  "firstname": "Jane",
  "lastname": "Doe",
  "totalprice": "abc",
  "depositpaid": true,
  "bookingdates": { "checkin": "2031-06-10", "checkout": "2031-06-15" }
}
```

## Expected result

**400 Bad Request**, with a message about the invalid field. Nothing is saved.

## Actual result

**200 OK**, and the booking is saved with wrong data:

| Sent | Status | What was saved |
| --- | --- | --- |
| `"totalprice": "abc"` | 200 | `"totalprice": null` (the price is lost) |
| `"totalprice": -50` | 200 | `"totalprice": -50` |
| `"checkin": "not-a-date"` | 200 | `"checkin": "0NaN-aN-aN"` (a corrupted value) |
| `checkin 2031-01-10`, `checkout 2031-01-05` | 200 | Checkout 5 days **before** checkin |
| `"depositpaid": "yes"` | 200 | `"depositpaid": true` (silently converted) |

Updating an existing booking has the same problem:

| Request | Status | What was saved |
| --- | --- | --- |
| `PUT` with `"totalprice": -50` and `"checkin": "not-a-date"` | 200 | `-50` and `"0NaN-aN-aN"` |
| `PATCH` with `"totalprice": "abc"` | 200 | `"totalprice": null` |

## Impact

- Bookings with no price or a negative price would break invoicing.
- `"0NaN-aN-aN"` is not a date: any system that reads it later may fail.
- A stay that ends before it starts should never exist.
- Silent conversions hide client mistakes instead of reporting them.
