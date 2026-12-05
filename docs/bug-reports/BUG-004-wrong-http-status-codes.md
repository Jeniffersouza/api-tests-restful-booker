# BUG-004: Several endpoints return the wrong HTTP status code

| Field | Value |
| --- | --- |
| **Severity** | Minor to Major: the operations work, but clients are told the wrong result |
| **Priority** | Medium |
| **Status** | Open |
| **Endpoints** | `GET /ping`, `POST /auth`, `POST /booking`, `DELETE /booking/{id}`, `PUT /booking/{id}` |
| **Environment** | https://restful-booker.herokuapp.com |
| **Found on** | 2026-12-05 · reproduced 3 of 3 on 2026-12-06 |
| **Automated tests** | `should return 404 when updating/deleting a booking that does not exist` in [`tests/booking-negative.spec.ts`](../../tests/booking-negative.spec.ts) (marked `test.fail`). The other tests use `response.ok()` with a comment, so they do not approve the wrong code. |

## Summary

HTTP status codes tell a client what happened. Several endpoints return codes that do not match the result, based on [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110#name-status-codes).

## Expected and actual results

| Request | Actual | Expected | Why it matters |
| --- | --- | --- | --- |
| `POST /auth` with a wrong password | **200** OK + `{"reason":"Bad credentials"}` | **401** Unauthorized | A failed login looks like a success. **Major.** |
| `PUT /booking/999999999` (does not exist) | **405** Method Not Allowed | **404** Not Found | 405 says PUT is not supported, which is false. |
| `DELETE /booking/999999999` (does not exist) | **405** Method Not Allowed | **404** Not Found | Same as above. |
| `DELETE /booking/{id}` (success) | **201** Created, body `Created` | **200** OK or **204** No Content | Nothing was created. |
| `POST /booking` (success) | **200** OK | **201** Created | A new resource was created. Minor. |
| `GET /ping` | **201** Created | **200** OK | A health check creates nothing. Minor. |

## Steps to reproduce

```http
POST /auth
Content-Type: application/json

{ "username": "admin", "password": "wrong-password" }
```

Answer: `200 OK` with `{"reason":"Bad credentials"}`.

## Impact

- The login case is the most serious. Any client that only checks the status code treats a failed login as a success.
- The 405 answers send developers looking for a routing problem instead of a missing booking.
- Generic HTTP tools, such as API gateways, retries and monitoring, rely on status codes and will react wrongly.
