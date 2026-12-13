# Encore · Event Ticket Booking System

**[Download the full assessment — Aman-Khan.bundle](https://drive.google.com/file/d/1jMpbBRy42_xoj_7Fa_nRGRlutz8uCTCJ/view?usp=sharing)**

The Git bundle is the assessment submission. It contains the source, all 15 original development commits, the test report, screenshots, setup guide and AI usage history. Choose **Download** in Google Drive if it says “No preview available”.

## Run locally

With Node.js 22.14+ and Git installed, run these commands from the download folder.

```sh
git clone Aman-Khan.bundle encore
cd encore
npm ci
npm run demo
```

Open [http://127.0.0.1:4000](http://127.0.0.1:4000) after the local demo starts. The first run may download MongoDB. The demo uses a disk-backed replica set. Sign up for a customer account or use the local admin account described in the bundled README.

## Review the submission

- Run `git log --reverse --oneline` inside the cloned bundle to review the red, green and refactor commits.
- Run `npm run coverage` for the API tests. For the browser tests, run `npx playwright install chromium` and then `npm run e2e`.
- The bundled `docs/test-report.md` records 23 passing API tests and 3 passing browser tests. Screenshots are under `docs/` and the ChatGPT conversation is under `prompts/`.

The project uses Node.js, Express, Mongoose, MongoDB, React, JavaScript, HTML, CSS and Tailwind. The original development history is preserved in the linked Git bundle.
