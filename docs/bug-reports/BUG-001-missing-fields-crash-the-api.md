# BUG-001: Missing required fields crash the API (500)

| Field | Value |
| --- | --- |
| **Severity** | Major: the server crashes instead of explaining what is wrong |
| **Priority** | High |
| **Status** | Open |
| **Endpoint** | `POST /booking` |
| **Environment** | https://restful-booker.herokuapp.com |
| **Found on** | 2026-12-05 · reproduced 3 of 3 on 2026-12-06 |
| **Automated tests** | `should reject a booking without {field}` in [`tests/booking-negative.spec.ts`](../../tests/booking-negative.spec.ts) (marked `test.fail`) |

## Summary

When a required field is missing from a new booking, the API answers **500 Internal Server Error**. A 500 means the server crashed. The client gets no hint about which field is missing.

## Steps to reproduce

Send a valid booking without `firstname`:

```http
POST /booking
Content-Type: application/json

{
  "lastname": "Doe",
  "totalprice": 150,
  "depositpaid": true,
  "bookingdates": { "checkin": "2031-06-10", "checkout": "2031-06-15" }
}
```

## Expected result

**400 Bad Request**, with a message that names the missing field. Nothing is saved.

## Actual result

**500 Internal Server Error**, with the body `Internal Server Error`. Nothing is saved.

| Request | Status |
| --- | --- |
| Without `firstname` | 500 |
| Without `lastname` | 500 |
| Without `totalprice` | 500 |
| Without `depositpaid` | 500 |
| Without `bookingdates` | 500 |
| Empty body `{}` | 500 |
| Without `additionalneeds` (optional field) | 200, saved correctly |

## Impact

- Clients cannot tell a mistake in their own request (4xx) from a server failure (5xx).
- Monitoring would report these as server outages.
- The same crash happens when `firstname` is a number instead of text.
