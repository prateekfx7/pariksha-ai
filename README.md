# Pariksha AI

Turn a PDF into a test of up to 100 multiple-choice questions, take it, and see which skills need work.
Built for officers and trainers in India's official statistics system.

> An independent project. Not a service of MoSPI or iGOT Karmayogi.

## What it does

- **Makes questions from your document.** Upload a PDF, TXT, MD or CSV file and ask for 5 to 100 questions. If the document is too short, you get fewer and the app tells you.
- **Lets you check them first.** Read every answer and remove any question before you start the test.
- **Runs the test.** There are 90 seconds per question, and your answers survive a page reload.
- **Tracks skill levels.** Results update six skills, shown against the target for your role. Longer tests count for more.
- **Suggests courses** for your largest gaps, from a sample catalogue.

## Try it

You need [Node.js](https://nodejs.org) 22 or later.

```bash
git clone https://github.com/prateekfx7/pariksha-ai.git
cd pariksha-ai
npm install
npm run dev
```

Open http://localhost:3000, choose **Make a test**, then **Open the demo**. The demo needs no database or AI key, and saves your work only in your browser.

For accounts, a PostgreSQL database and AI-written questions, follow the [setup guide](app/README.md).

## Where your data goes

| Data | Where it goes |
|---|---|
| The PDF file | Stays in your browser. It is never uploaded. |
| The text inside it | Sent to Google Gemini only when AI questions are on. Leave AI off for restricted documents. |
| Tests and scores | Your PostgreSQL database, or your browser in the demo. |

## Known limits

- AI can write wrong answers. A person must check the questions before any official use.
- Scanned PDFs do not work, because there is no text recognition yet.
- The Analytics page and the course list use sample data. There is no live iGOT connection.
- There is no password reset by email and no limit on sign-in attempts yet.

## Project layout

| Path | Contents |
|---|---|
| `app/` | The Next.js app and its [setup guide](app/README.md) |
| `app/src/app/api/` | Server routes for accounts, tests and question generation |
| `app/src/lib/` | Question generation, scoring and database code |
| `app/db/schema.sql` | PostgreSQL tables |
| `app/tests/` | Unit and API tests |
| `docs/PRD.md` | [Product requirements](docs/PRD.md) |

Built with Next.js 16, React 19, PostgreSQL and the Gemini API.
