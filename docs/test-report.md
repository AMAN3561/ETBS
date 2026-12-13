# Encore test report

Run on 13 December 2026 from a clean clone of the implementation. All tests passed.

| Suite | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: |
| Node test runner + Supertest | 23 | 0 | 0 |
| Playwright + Chromium | 3 | 0 | 0 |
| **Total** | **26** | **0** | **0** |

## Environment

- Debian Linux x86-64, Node.js 24.24.0, npm 11.21.3
- MongoDB 7.0.14 with WiredTiger, temporary single-node replica sets
- Chromium 143.0.7499.0, production Vite build, 1440 × 1024 desktop and 390 × 844 mobile viewports
- Dependency installation with npm ci using the lockfile and cached packages
- MONGOMS_SYSTEM_BINARY and CHROMIUM_PATH pointed to the locally installed test executables

## API coverage

The measured server code reached **96.40% line**, **92.51% branch** and **96.77% function** coverage. The figures cover the Express app, configuration, controllers, middleware, models, routes and utilities listed below. They exclude startup scripts, fixtures, the frontend and dependencies. Browser tests exercise the UI separately.

## Key observations

- Two requests for the final seat produced exactly one confirmation and one HTTP 409.
- A simulated booking insertion failure left the number of seats unchanged.
- Two cancellations of one order restored its seats once. A different user and an admin could not cancel it.
- Rescheduling an event changed the displayed time, while preserving the original booking price.
- The mobile flow rejected booking a sold-out event and filtered correctly for free tickets.

## Reproduce

Run `npm ci`, `npm run coverage`, `npx playwright install chromium` and `npm run e2e`. The browser tests start their own server. See [README](../README.md) for configuration.

### Node test output

```text
✔ registration creates a regular user, hashes the password and issues a usable token (3901.320814ms)
✔ email is unique regardless of whitespace and case (673.032276ms)
✔ registration rejects missing fields, invalid email and invalid password lengths (59.531666ms)
✔ login accepts valid credentials and rejects bad or unknown credentials (1797.036258ms)
✔ private routes reject missing, malformed, expired and deleted-user tokens (453.22886ms)
✔ booking routes require authentication and reject invalid IDs (9054.24447ms)
✔ a confirmed booking keeps its original price, owner, tickets, event and timestamp (1355.680116ms)
✔ missing, negative, zero, fractional, string and excess tickets leave seats intact (1673.928318ms)
✔ cannot book or cancel once the event starts (845.251192ms)
✔ only the owner may cancel, once, restoring the exact quantity (819.543445ms)
✔ two requests for the last seat produce one confirmation (492.183528ms)
✔ two simultaneous cancellations restore tickets only once (692.389914ms)
✔ failed booking insert rolls back the seat deduction (293.996328ms)
✔ confirmed tickets block deletion and cancelled history survives deletion (1062.267337ms)
✔ an admin reschedule updates the booking without changing the price paid (1463.29731ms)
✔ all event routes require login and only an admin can change an event (11261.485744ms)
✔ admin can create, edit, add seats and delete an event (706.577502ms)
✔ duplicate event codes are rejected on create and edit, including case variants (250.374794ms)
✔ rejects missing fields, bad IDs, invalid dates, prices and seat changes (404.334368ms)
✔ upcoming list is chronological, excludes past events and includes sold-out events (246.938012ms)
✔ search combines name, venue, category, date and price with inclusive endpoints (912.315858ms)
✔ malformed and reversed search ranges return clear errors (263.465775ms)
✔ capacity additions cannot overflow the limit and malformed JSON is rejected (683.15425ms)
ℹ tests 23
ℹ suites 0
ℹ pass 23
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 65741.358086
ℹ start of coverage report
ℹ -------------------------------------------------------------------------
ℹ file                 | line % | branch % | funcs % | uncovered lines
ℹ -------------------------------------------------------------------------
ℹ Backend              |        |          |         | 
ℹ  app.js              | 100.00 |   100.00 |    0.00 | 
ℹ  config              |        |          |         | 
ℹ   database.js        |  73.33 |    50.00 |  100.00 | 5-6 10-11
ℹ   localMongo.js      | 100.00 |    66.67 |  100.00 | 
ℹ  controllers         |        |          |         | 
ℹ   auth.js            |  93.44 |    90.32 |  100.00 | 37-38 55-56
ℹ   Booking.js         |  97.67 |    93.55 |  100.00 | 54-55
ℹ   Event.js           |  94.44 |    86.54 |  100.00 | 44-45 86-87 106-107
ℹ  middlewares         |        |          |         | 
ℹ   auth.js            | 100.00 |   100.00 |  100.00 | 
ℹ   authorizedroles.js | 100.00 |   100.00 |  100.00 | 
ℹ   errorHandler.js    | 100.00 |   100.00 |  100.00 | 
ℹ   validateId.js      | 100.00 |   100.00 |  100.00 | 
ℹ  models              |        |          |         | 
ℹ   Booking.js         | 100.00 |   100.00 |  100.00 | 
ℹ   Event.js           | 100.00 |   100.00 |  100.00 | 
ℹ   User.js            | 100.00 |   100.00 |  100.00 | 
ℹ  routes              |        |          |         | 
ℹ   authRoutes.js      | 100.00 |   100.00 |  100.00 | 
ℹ   bookingRoutes.js   | 100.00 |   100.00 |  100.00 | 
ℹ   eventRoutes.js     | 100.00 |   100.00 |  100.00 | 
ℹ  utils               |        |          |         | 
ℹ   BookingError.js    | 100.00 |   100.00 |  100.00 | 
ℹ   eventValidation.js |  96.23 |    98.41 |  100.00 | 23-24
ℹ -------------------------------------------------------------------------
ℹ all files            |  96.40 |    92.51 |   96.77 | 
ℹ -------------------------------------------------------------------------
ℹ end of coverage report
```

### Playwright output

```text
✓  1 e2e/tickets.spec.js:20:1 › register, filter events, book two tickets and cancel them (16.2s)
✓  2 e2e/tickets.spec.js:51:1 › admin creates, edits, adds seats and deletes an event (9.4s)
✓  3 e2e/tickets.spec.js:77:1 › mobile layout, sold-out event and filters (3.9s)
3 passed (54.3s)
```
