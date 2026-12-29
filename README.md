# api-tests-restful-booker

[![API Tests](https://github.com/Jeniffersouza/api-tests-restful-booker/actions/workflows/api-tests.yml/badge.svg)](https://github.com/Jeniffersouza/api-tests-restful-booker/actions/workflows/api-tests.yml)
![Playwright](https://img.shields.io/badge/Playwright-1.65-2EAD33?logo=playwright&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Automated API tests for [Restful Booker](https://restful-booker.herokuapp.com), a hotel booking API built for testing practice. The tests use **Playwright's `request`** and **TypeScript**, with no browser involved.

The suite covers authentication, the full booking CRUD, permissions, missing resources and invalid input. It found **13 bugs**, documented in [4 bug reports](#known-bugs).

## Highlights

- **31 tests** run in CI on every push, in seconds (no browser, only HTTP calls)
- **Full CRUD coverage**: create, read, list and filter, update (PUT and PATCH), delete
- **Negative testing**: missing token, invalid token, ids that do not exist, missing fields, wrong types, impossible dates
- **Self-cleaning tests**: every booking a test creates is deleted afterwards, even when the API wrongly saves invalid data
- **Known bugs as code**: 13 tests describe the *correct* behaviour and are marked with `test.fail()`, so the suite stays green but alerts us if the API changes
- **No secrets in the code**: credentials come from a local `.env` file or GitHub secrets

![Playwright HTML report: 31 of 31 tests passed](docs/images/test-report.png)

## Test coverage

| Area | Tests | What is checked |
| --- | --- | --- |
| Health and auth | 3 | API is up, token with valid and invalid credentials |
| Booking CRUD and filters | 10 | Create, get, filter, update (PUT and PATCH), delete |
| Negative cases | 18 | Missing or invalid token, ids that do not exist, missing fields, invalid values |

<details>
<summary><b>Full list of scenarios by endpoint</b></summary>

<br>

✅ passing · 🐞 known bug (`test.fail`, see [Known bugs](#known-bugs))

| Endpoint | Scenario | Result |
| --- | --- | --- |
| `GET /ping` | should respond to the health check | ✅ |
| `POST /auth` | should create a token with valid credentials | ✅ |
| `POST /auth` | should not create a token with invalid credentials | ✅ |
| `POST /booking` | should create a booking | ✅ |
| `POST /booking` | should reject a booking without firstname, lastname, totalprice, depositpaid or bookingdates (5 tests) | 🐞 BUG-001 |
| `POST /booking` | should reject a booking with a non-numeric price, a negative price, an invalid date, or a check-out before the check-in (4 tests) | 🐞 BUG-002 |
| `GET /booking/{id}` | should get a booking by id | ✅ |
| `GET /booking/{id}` | should return 404 when getting a booking that does not exist | ✅ |
| `GET /booking` | should filter bookings by name | ✅ |
| `GET /booking` | should return no bookings when the name does not match | ✅ |
| `GET /booking` | should filter bookings by check-in date | ✅ |
| `GET /booking` | should include bookings that check in on the filter date | 🐞 BUG-003 |
| `GET /booking` | should filter bookings by check-out date | 🐞 BUG-003 |
| `PUT /booking/{id}` | should update a booking | ✅ |
| `PUT /booking/{id}` | should not update a booking without a token / with an invalid token (2 tests) | ✅ |
| `PUT /booking/{id}` | should return 404 when updating a booking that does not exist | 🐞 BUG-004 |
| `PATCH /booking/{id}` | should partially update a booking | ✅ |
| `PATCH /booking/{id}` | should not partially update a booking without a token / with an invalid token (2 tests) | ✅ |
| `DELETE /booking/{id}` | should delete a booking | ✅ |
| `DELETE /booking/{id}` | should not delete a booking without a token / with an invalid token (2 tests) | ✅ |
| `DELETE /booking/{id}` | should return 404 when deleting a booking that does not exist | 🐞 BUG-004 |

</details>

**Total: 31 tests, of which 18 pass and 13 are known bugs.**

## Known bugs

| ID | Title | Severity |
| --- | --- | --- |
| [BUG-001](docs/bug-reports/BUG-001-missing-fields-crash-the-api.md) | Missing required fields crash the API (500) | Major |
| [BUG-002](docs/bug-reports/BUG-002-invalid-data-is-saved.md) | Invalid booking data is saved without validation | Critical |
| [BUG-003](docs/bug-reports/BUG-003-date-filters-do-not-follow-the-docs.md) | Date filters do not follow the documentation | Major |
| [BUG-004](docs/bug-reports/BUG-004-wrong-http-status-codes.md) | Several endpoints return the wrong HTTP status code | Minor to Major |

Each report has steps to reproduce, expected and actual results, impact, and a link to the test that proves it. Every bug was reproduced 3 out of 3 times.

**Why `test.fail()`?** A known-bug test describes what the API *should* do. Playwright expects it to fail, so the suite stays green. If the API is fixed, the test starts passing, Playwright reports it as an error, and that tells us to remove the marker.

## Tech stack

| Tool | Purpose |
| --- | --- |
| [Playwright](https://playwright.dev) `request` | HTTP calls, assertions, fixtures, HTML report |
| TypeScript (strict mode) | Type safety: mistakes are caught before the tests run |
| Node.js 20.12+ | Runtime (uses `process.loadEnvFile` to read `.env`) |
| GitHub Actions | Runs the tests on every push and pull request |

## Project structure

```
api-tests-restful-booker/
├── .github/workflows/
│   └── api-tests.yml          CI pipeline: type check, run tests, upload report
├── docs/bug-reports/          The 4 bug reports
├── docs/images/               Report screenshot used in this README
├── fixtures/
│   ├── env.ts                 Reads required environment variables
│   └── test.ts                Fixtures: auth token and self-cleaning bookings
├── test-data/
│   └── booking.ts             Booking type and builder for valid test data
├── tests/
│   ├── health.spec.ts         GET /ping
│   ├── auth.spec.ts           POST /auth
│   ├── booking.spec.ts        CRUD and filters
│   └── booking-negative.spec.ts  Permissions, missing ids, invalid data
├── .env.example               Template for the local .env file
└── playwright.config.ts       Base URL, headers, retries, reporters
```

## Design decisions

**Fixtures for setup and cleanup.** The `token` fixture logs in and hands the test a token. The `bookings` fixture creates bookings and deletes them after the test, and it checks that each delete worked. Tests never depend on data created by other tests, so they can run in parallel and in any order.

**A data builder.** `buildBooking()` returns a valid booking with a unique last name. Tests change only what they care about: `buildBooking({ totalprice: -50 })`.

**Data-driven tests.** One loop creates a separate test for each required field. Each test has its own name in the report, and adding a case is one line.

**Probe first, then test.** Before writing a test, the real API response was checked and compared with the official documentation. The tests are based on observed behaviour, not on guesses.

**Do not approve a wrong status code.** When the API answers with the wrong code but the action works, for example `200` on create, the test checks `response.ok()` and leaves a comment. It does not assert the wrong code as if it were correct.

**Read it back.** Update tests do a second `GET` to confirm the change was saved, not only shown in the response.

**Arrange, Act, Assert.** Each test prepares its data, makes one call, then checks the result.

## How to run

Requires [Node.js](https://nodejs.org) 20.12 or newer. No browser download is needed.

```bash
git clone https://github.com/Jeniffersouza/api-tests-restful-booker.git
cd api-tests-restful-booker
npm install
cp .env.example .env     # on Windows: copy .env.example .env
```

Fill in `BOOKER_USERNAME` and `BOOKER_PASSWORD` in `.env`. The values are published in the [API docs](https://restful-booker.herokuapp.com/apidoc/index.html#api-Auth-CreateToken). Then run:

| Command | What it does |
| --- | --- |
| `npm test` | Runs all tests |
| `npx playwright test tests/auth.spec.ts` | Runs one file |
| `npx playwright test --repeat-each=3` | Runs every test 3 times to check stability |
| `npm run report` | Opens the HTML report of the last run |
| `npm run typecheck` | Checks TypeScript types |

## Continuous integration

The [workflow](.github/workflows/api-tests.yml) runs on every push and pull request to `main`, and can also be started by hand. It also runs on a schedule every Monday at 06:00 UTC, so a change in the API under test is caught even when the code does not change. It does the following:

1. Installs dependencies with `npm ci`
2. Checks TypeScript types
3. Runs the tests, with credentials from the `BOOKER_USERNAME` and `BOOKER_PASSWORD` repository secrets
4. Uploads the HTML report as an artifact, kept for 14 days

## Notes

Restful Booker is a **public, shared** API. Other people create and delete bookings on it, and its data is reset from time to time. CI uses 2 retries to absorb rare failures caused by that.

## Related project

[playwright-saucedemo](https://github.com/Jeniffersouza/playwright-saucedemo) covers end-to-end UI tests with Playwright, on 5 browsers and devices.

## License

[MIT](LICENSE)
