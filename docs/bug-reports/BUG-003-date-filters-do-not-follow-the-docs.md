# BUG-003: Date filters do not follow the documentation

| Field | Value |
| --- | --- |
| **Severity** | Major: searches return wrong bookings |
| **Priority** | Medium |
| **Status** | Open |
| **Endpoint** | `GET /booking?checkin=...` and `GET /booking?checkout=...` |
| **Environment** | https://restful-booker.herokuapp.com |
| **Found on** | 2026-12-05 · reproduced 3 of 3 on 2026-12-06 |
| **Automated tests** | `should include bookings that check in on the filter date` and `should filter bookings by check-out date` in [`tests/booking.spec.ts`](../../tests/booking.spec.ts) (marked `test.fail`) |

## Summary

The [API documentation](https://restful-booker.herokuapp.com/apidoc/index.html#api-Booking-GetBookings) says both filters "return bookings that have a date **greater than or equal to** the set date". The `checkin` filter leaves out the same day, and the `checkout` filter works the other way round.

## Steps to reproduce

1. Create a booking with `checkin: 2031-06-10` and `checkout: 2031-06-15`.
2. Search with each filter below and check whether the booking id is in the result.

## Expected and actual results

| Filter | Expected (docs: ≥) | Actual | |
| --- | --- | --- | --- |
| `checkin=2031-06-09` (day before) | included | included | ✅ |
| `checkin=2031-06-10` (same day) | included | **not included** | ❌ uses `>` instead of `>=` |
| `checkout=2031-06-14` (day before) | included | **not included** | ❌ inverted |
| `checkout=2031-06-16` (day after) | not included | **included** | ❌ inverted |

The `checkout` filter behaves like "less than or equal to", the opposite of the docs.

## Impact

- Searching for guests arriving on a given day misses everyone who arrives that day.
- Searching by check-out date returns the wrong bookings, so any report built on it is wrong.
