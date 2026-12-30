# Pariksha AI

Pariksha AI finds an officer's skill gaps with a test, then lists the iGOT Karmayogi courses that match those gaps.
Built for officers and trainers in India's Official Statistical System.

> A student project by team Aura Farmers, Oriental Institute of Science & Technology, Bhopal. Not a service of MoSPI or iGOT Karmayogi.

## The problem

Nobody measures an officer's real skill gaps, so training stays generic. Finding a course is manual, trainers write quizzes by hand, and no one tracks which skills need a refresh.

## How it works

1. **Create a Pariksha ID** with Google or with an email and password.
2. **Take the competency test.** 30 questions, six skills, 30 minutes. Every answer has an explanation.
3. **See your gaps** against the target for your role.
4. **Open your courses.** They unlock after the test, with your biggest gap first. You take them on iGOT Karmayogi.
5. **Keep levels current.** Make a test of up to 100 questions from your own PDF. Analytics shows your scores, weak difficulty levels and skills that need a new test.

## Run it

You need [Node.js](https://nodejs.org) 22 or later and a PostgreSQL database. Follow the [setup guide](app/README.md), which also covers Google sign-in.

## Where your data goes

| Data | Where it goes |
|---|---|
| Account, answers and levels | Your PostgreSQL database |
| The PDF file | Stays in your browser. It is never uploaded. |
| The text inside the PDF | Your server, to make the questions. It goes to an AI provider (OpenRouter or Google Gemini) only when AI questions are on, so leave AI off for restricted documents. |

## Known limits

- The course list is a saved copy of 110 courses that iGOT shows publicly. The full catalogue needs an iGOT login. Few of the 110 are about statistics.
- We matched courses to skills by hand and set the role targets ourselves. Neither is an official norm.
- The app cannot see whether you finished a course on iGOT.
- AI can write wrong answers. A person must check the questions before any official use.
- Scanned PDFs, PowerPoint files and videos do not work yet.
- There is no department-level view, password reset or limit on sign-in attempts yet.

## Project layout

| Path | Contents |
|---|---|
| `app/` | The Next.js app and its [setup guide](app/README.md) |
| `app/src/app/api/` | Server routes for accounts, tests and question generation |
| `app/src/data/` | Course list, skills and role targets |
| `app/db/schema.sql` | PostgreSQL tables |
| `app/tests/` | Unit, API and Google sign-in tests |
| `docs/PRD.md` | [Product requirements](docs/PRD.md) |

Built with Next.js 16, React 19, PostgreSQL, and OpenRouter or Gemini for AI questions. Some interface parts come from affectUI and React Bits; see [their licences](app/src/components/vendor/NOTICE.md).
