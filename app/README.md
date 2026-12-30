# Pariksha AI

Upload a PDF, get up to 100 multiple-choice questions from it, take the test and see your skill gaps.
Next.js app with a PostgreSQL database. The product spec is in [docs/PRD.md](../docs/PRD.md).

## Set up

You need Node 22 or later and a PostgreSQL database.

```bash
npm install
cp env.example .env.local   # then set DATABASE_URL and, optionally, GEMINI_API_KEY
npm run db:setup            # creates the tables, safe to run again
npm run dev
```

- **No `DATABASE_URL`:** accounts are off. The demo still works and saves in the browser.
- **No `GEMINI_API_KEY`:** the app makes fill-in-the-blank questions from the document's own sentences. An officer can also add a personal key in Settings.
- **With a key:** document text is sent to Google. Do not use it for restricted documents. Google may use free-tier data to improve its products.
- `GENERATION_DAILY_LIMIT` caps the questions each officer can make per day with the shared key.

Production must run over HTTPS, because the sign-in cookie is `Secure`.

## Moving from Supabase

Old Supabase data is not copied. Export it before you close that project if you need it. Passwords cannot be moved, so officers create new accounts.

## Tests

```bash
npm test
```

This runs the unit tests and skips the API tests. To run those too, start the mock Gemini server and a production build against an empty test database, each in its own terminal:

```bash
PORT=4010 node tests/mock-gemini.mjs
```

```bash
npm run build
GEMINI_API_KEY=mock GEMINI_BASE_URL=http://127.0.0.1:4010 GENERATION_DAILY_LIMIT=100 INSECURE_COOKIES=1 npx next start -p 3107
```

```bash
TEST_BASE_URL=http://localhost:3107 npm test
```

The tests add users to the database, so never point them at the real one.
