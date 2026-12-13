# Encore · Event Ticket Booking System

**[Download the full assessment — Aman-Khan.bundle](https://drive.google.com/file/d/1jMpbBRy42_xoj_7Fa_nRGRlutz8uCTCJ/view?usp=sharing)**

The Git bundle is the assessment submission. It contains the source, all 15 original development commits, the test report, screenshots, setup guide and AI usage history. Choose **Download** in Google Drive if it says “No preview available”.

Encore is a full-stack ticket booking application for the Incubyte TDD kata. Users can register, search upcoming events, reserve multiple tickets, review their bookings and cancel before the show starts. Admins can create events, change event details, add capacity and delete events that have no confirmed bookings.

![Encore discovery page with a featured festival and upcoming events](docs/discover.png)

**Stack** · Node.js, Express, JavaScript, Mongoose and MongoDB on the server. React, HTML5, Tailwind CSS, custom CSS and Vite on the client. The browser and API share one origin in the built app.

## Start locally

Use Node.js 22.14+ or 24 LTS, npm and Git. Run the commands from the repository root. If you received a Git bundle, clone it first.

```sh
git clone Aman-Khan.bundle encore
cd encore
npm ci
npm run demo
```

If you already cloned the repository, start with `npm ci`. Wait for “Local demo ready” and open [http://127.0.0.1:4000](http://127.0.0.1:4000). The first launch downloads a MongoDB binary if it isn't cached. To use an installed compatible binary, set `MONGOMS_SYSTEM_BINARY` to the absolute path of `mongod`. Leave port 27039 free for the local replica set.

| Account | How to access |
| --- | --- |
| Customer | Choose **Sign up** and create an account. |
| Local demo admin | Use `admin@example.test` with `encore-demo`. Choose **Manage events**. |

The demo starts a real, disk-backed MongoDB replica set using the development launcher from `mongodb-memory-server-core`. WiredTiger stores the data in `.data/` across restarts. It inserts sample events on first use and binds the web app to loopback. Stop it with Ctrl+C. The demo signing key rotates at every startup, so log in again after restarting. Use only test data here.

### Run with your own database

The normal server connects directly to MongoDB via Mongoose. Use a dedicated MongoDB Atlas database, or a local MongoDB replica set. A standalone instance cannot commit the two-document booking transaction.

For a new local single-node development database, run the following in a separate terminal with MongoDB installed. Keep the server running.

```sh
mkdir -p .data/local
mongod --dbpath .data/local --replSet rs0 --bind_ip 127.0.0.1 --port 27017
```

Initialize that set once using the MongoDB shell in another terminal. Skip these two MongoDB commands when using Atlas.

```sh
mongosh "mongodb://127.0.0.1:27017" --eval 'rs.initiate({_id:"rs0", members:[{_id:0,host:"localhost:27017"}]})'
```

From the project root, install dependencies if needed and prepare the environment.

```sh
npm ci
cp .env.example .env
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Set `JWT_SECRET` in `.env` to the generated value. Set `MONGODB_URL` to your connection string including a database name. The example points to the local replica set. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` to your own values for seeding. Use a unique password with at least eight characters and at most 72 UTF-8 bytes. The seed command refuses to promote an existing customer and preserves existing event codes. Do not commit your environment file.

```sh
npm run seed
npm run build
npm start
```

Open [http://localhost:4000](http://localhost:4000). Seed only a development database where you want sample events. In development, run `npm run dev` in one terminal and `npm run client` in another. Open the Vite URL printed in the second terminal. Vite proxies /api to port 4000. Stop the local demo before using that port.

## Try a booking

1. Sign up and search for “Piano”. Open **Jazz After Hours**, select two tickets and check that the total is ₹1,598.
2. Confirm, then open **My bookings** to see the confirmation. Refresh the page to verify persistence.
3. Cancel the booking. Search for the event again and check that both seats returned.
4. Log out using the avatar menu, sign in as the demo admin and try the edit, add seats and delete controls.

## REST API

Use JSON bodies. Registration and login return a token and a public user profile. Send `Authorization: Bearer <token>` on all other endpoints. Tokens expire after eight hours. The middleware looks up the current role in MongoDB. Public registration always creates a regular user.

| Method and path | Access | Inputs or result |
| --- | --- | --- |
| POST /api/auth/register | Public | name, email, password |
| POST /api/auth/login | Public | email, password |
| GET /api/auth/me | Signed in | Current profile |
| GET /api/events | Signed in | Upcoming events sorted by start time |
| GET /api/events/search | Signed in | Combine name, venue, category, startDate, endDate, minPrice, maxPrice or q |
| POST /api/events | Admin | Create an event using the example below |
| PUT /api/events/:id | Admin | Any editable fields except seat counts |
| DELETE /api/events/:id | Admin | Delete only when no tickets are outstanding |
| POST /api/events/:id/add-seats | Admin | `{"seats":50}` |
| POST /api/events/:id/book | Signed in | `{"tickets":2}` |
| GET /api/bookings/me | Signed in | Own confirmed and cancelled bookings, newest first |
| POST /api/bookings/:id/cancel | Booking owner | Cancel once before start |

Example event body, with the date adjusted to a future show.

```json
{
  "eventCode": "LIVE-101",
  "name": "Acoustic Evening",
  "venue": "Studio Hall, Delhi",
  "category": "Music",
  "dateTime": "2035-08-24T19:30:00+05:30",
  "ticketPrice": 499.50,
  "seatsAvailable": 80
}
```

Categories are Music, Comedy, Sports, Theatre, Tech, Art, Concert and Conference. Codes are case-insensitive and may contain letters, numbers, underscores and dashes. Prices are in INR with up to two decimal places. The UI displays and edits Indian Standard Time. The API accepts ISO timestamps with offsets and stores dates as UTC. Date-only search bounds use inclusive UTC days. The UI sends explicit IST boundaries. Text searches are literal and case-insensitive. For example, `/api/events/search?venue=delhi&category=music&maxPrice=900`.

Errors include `success: false` and a message. Invalid inputs return 400, invalid sessions 401, role or ownership violations 403, missing resources 404 and conflicts such as insufficient inventory 409.

## Why the last seat is safe

[Booking.js](Backend/controllers/Booking.js) checks the event start time and remaining seats in the same MongoDB update that decrements availability. A transaction commits that update with the booking insert. If a second request races for the last seat, the conditional update can succeed for only one request. If the insert fails, the seat deduction rolls back.

The server multiplies integer paise by quantity and stores the original unit price and total. A later edit to the event price cannot change a paid total. A cancellation checks ownership, status and the current event start time. It returns the tickets and marks the booking cancelled in one transaction. A retry sees the updated status. A cancelled booking keeps a snapshot even when the event is later deleted.

Capacity changes have a dedicated endpoint. A normal event edit cannot overwrite a concurrent sale. The delete query requires available seats to equal capacity. Both capacity and per-ticket price are capped at one million to keep totals within safe integer precision in paise.

## Tests and TDD

```sh
npm test
npm run coverage
npx playwright install chromium
npm run e2e
```

The API suite uses Node's test runner and Supertest with isolated MongoDB replica sets. It never points at your configured database. The browser suite builds the client, starts a fresh test server on port 4190 and drives Chromium. Set `CHROMIUM_PATH` to use a compatible local executable. No external database credentials are required. The optional environment variable `CAPTURE=1` refreshes the six README screenshots during a browser run.

See the [test report](docs/test-report.md) for the measured results. The history records the failing tests for auth, events, bookings and browser journeys, followed by the implementation and cleanup. Run `git log --reverse --oneline` to review the sequence.

## Screenshots

| Sign in | Checkout |
| --- | --- |
| ![Login page](docs/login.png) | ![Selecting two tickets](docs/checkout.png) |

| My bookings | Admin |
| --- | --- |
| ![Booking confirmation](docs/bookings.png) | ![Admin controls](docs/admin.png) |

<details>
<summary>Mobile discovery screen</summary>

<img src="docs/mobile.png" alt="Event discovery on a 390 pixel mobile screen" width="320">

</details>

[Event photography credits](docs/photography.md) · DM Sans from Fontsource · Lucide icons.

## My AI Usage

I used ChatGPT (OpenAI Codex) to understand how the booking logic works, debug setup issues and test the app. I chose Node.js, Express and MongoDB and asked ChatGPT to follow the way I organise controllers, routes and models in my StockPilot project. I also used it to generate the backend and React frontend code, write and run the tests, and prepare the documentation.

When I first ran Encore on my Mac, Node couldn’t find `dotenv` and the terminal showed `vite: command not found`. I shared both errors with ChatGPT. It helped me trace them to missing dependencies and explained why I needed to install the development packages as well. I then ran the project locally and checked it in my browser.

The [booking tests](Backend/test/bookings.test.js) helped me understand two different problems. When two people try to book the last seat, the database checks availability and deducts the seat in one operation. If saving the booking fails after that, the transaction puts the seat back. Seeing both cases tested made the reason for each step clearer to me.

The [prompts folder](prompts/) contains the conversation through packaging and the original attachments. The [Git bundle](https://drive.google.com/file/d/1jMpbBRy42_xoj_7Fa_nRGRlutz8uCTCJ/view?usp=sharing) preserves the original development commits with AI co-author credits.

## Scope

This kata handles ticket counts, without payments or assigned seat numbers. Bookmarks are local to the browser and account. The sample events are fictional. Before public deployment I would add request throttling, booking idempotency, production session controls and operational monitoring.
