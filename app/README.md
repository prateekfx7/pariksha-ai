# Pariksha AI: setup

Next.js app with a PostgreSQL database. The product spec is in [docs/PRD.md](../docs/PRD.md).

You need Node 22 or later and a PostgreSQL database.

```bash
npm install
cp env.example .env.local   # then set DATABASE_URL
npm run db:setup            # creates or updates the tables, safe to run again
npm run dev
```

## Google sign-in

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create an **OAuth client ID** of type **Web application**.
2. Add this authorised redirect URI: `http://localhost:3000/api/auth/google/callback`. Add the same path on your live domain later.
3. Put the ID and secret in `.env.local` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Set `APP_URL` to the address you open in the browser.
4. Restart the app.

Until this is done, the Google button is disabled and people sign in with email and password.
If someone signs in with Google using the email of an existing password account, Google takes over that account and the old password stops working.

## Officers and trainers

The sign-in page has two sides. An account is one or the other, set when it is created. Anyone can create a trainer account: it gives no access to other people's data until an officer adds that trainer's code.

- **Officers** take the competency test, then get a dashboard with role readiness, courses, a schedule and an assistant. They can make practice tests and add a trainer's test with its code. A trainer's test can be taken once, and its answers open afterwards.
- **Practice:** an officer can retake the questions they last got wrong, 20 at a time. It changes no level, XP or chart.
- **Certificate:** a PDF that opens when an officer meets all six targets. It says it is not a government certificate.
- **Trainers** make tests, share them with a code and an optional due date, and see each officer's score and the questions most got wrong.

- **Reminders:** a trainer can send a message to officers who have not finished, once a day per officer. It shows on their dashboard. The app sends no email.
- **Departments:** average levels by department, open to every signed-in account. A department with fewer than 5 tested officers is hidden.

## Animation

Animations use [GSAP](https://gsap.com) (`src/lib/motion.js`, `src/app/landingMotion.js`), under GSAP's standard no-charge license. They are off for people who set their device to reduce motion.

Run `npm run db:setup` after updating. It adds the new columns and is safe to run again.

## AI questions

Set one key in `.env.local`. If both are set, OpenRouter is used.

- **`OPENROUTER_API_KEY`:** get one at [openrouter.ai/keys](https://openrouter.ai/keys). The app uses only free models, so nothing is billed. Change them with `OPENROUTER_MODELS`; a model without `:free` in its name costs money.
- **`GEMINI_API_KEY`:** uses Google Gemini directly.
- **No key:** the app makes fill-in-the-blank questions from the document's own sentences.

A free OpenRouter account allows 20 requests a minute and 50 a day, shared by everyone on the site. The app asks for 20 questions per request, so a 100-question test needs at least 5 requests. One real run took 8 requests and 4 min 44 s. Each assistant message is one more request.

Questions can also come from a link. The server opens public pages and PDFs only, refuses private addresses and stops at 25 MB. Sites that block apps or need a sign-in do not work.

With any key, document text leaves your server. Free models may store it or train on it, so do not use them for restricted documents.

- `GENERATION_DAILY_LIMIT` caps the questions each officer can make per day with the shared key.

## Course list

```bash
npm run courses:refresh
```

This saves the courses iGOT shows publicly to `src/data/courses.json`. It can run on a schedule. A person must then match new courses to skills in `src/data/courses.js`.

Production must run over HTTPS, because the sign-in cookie is `Secure`.

## Moving from Supabase

Old Supabase data is not copied. Export it before you close that project if you need it. Passwords cannot be moved, so officers create new accounts.

## Tests

```bash
npm test
```

This runs the unit tests and skips the API tests. To run those too, start the mock servers and a production build against an empty test database, each in its own terminal:

```bash
PORT=4010 node tests/mock-gemini.mjs
```

```bash
node tests/mock-google.mjs
```

```bash
npm run build
GOOGLE_CLIENT_ID=test-client GOOGLE_CLIENT_SECRET=test-secret GOOGLE_AUTH_URL=http://localhost:4600/auth GOOGLE_TOKEN_URL=http://localhost:4600/token APP_URL=http://localhost:3107 GEMINI_API_KEY= OPENROUTER_API_KEY=mock OPENROUTER_MODELS= OPENROUTER_BASE_URL=http://127.0.0.1:4010 GENERATION_DAILY_LIMIT=100 INSECURE_COOKIES=1 npx next start -p 3107
```

```bash
TEST_GOOGLE=1 TEST_BASE_URL=http://localhost:3107 npm test
```

The tests add users to the database, so never point them at the real one.
