# PRD: Pariksha AI v2

Date: 30 December 2026. Status: built on branch `feat/postgres-100q-redesign`, waiting for owner review.

## Problem

1. **Data never reached the database.** The Supabase client sent an email where the tables expect a UUID, so skills, attempts and enrolments failed silently.
2. **The generator did not read PDFs.** It sent only the file name. It also called `gemini-2.0-flash`, which Google has shut down, then fell back to five fixed template questions.
3. **Generated quizzes could not be taken.** The generator and the quiz page used different field names.
4. **The interface made claims the product cannot support**, such as 98.4% accuracy, user reviews and encryption standards.

## Goal

An officer uploads a PDF, gets up to 100 questions drawn from that document, takes the test, and sees a skill level that reflects the result and is still there at the next sign-in.

## Users

- **Officer:** takes tests, sees gaps, picks courses.
- **Trainer:** turns a manual or circular into a question set and checks it before use.
- **Training lead:** looks at gaps by department. This view still uses sample data.

## Requirements

| # | Requirement | Accepted when |
|---|---|---|
| R1 | Plain PostgreSQL, no Supabase | No Supabase package or code remains; schema runs on stock Postgres 13+ |
| R2 | Accounts and sessions | Passwords are hashed with scrypt; session tokens are stored hashed; cookie is HttpOnly |
| R3 | One officer cannot read another's data | Requests for another account's quiz return 404 |
| R4 | Up to 100 questions from a PDF | A long enough PDF gives exactly 100 distinct, valid questions |
| R5 | No padding | If the document supports fewer, the app says how many it made |
| R6 | Server-side marking | Score and skill level are calculated on the server from the stored answers |
| R7 | Works without an AI key | Fill-in-the-blank questions are built from the document and labelled as such |
| R8 | Spend control | The shared key needs a signed-in officer and has a daily question limit |
| R9 | New landing page and dashboard | Usable at 390 px and 1440 px; no unsupported claims |

## How generation works

1. The browser extracts the PDF text. The file itself is not uploaded.
2. The request is split into batches of 10, each covering a different part of the document.
3. Gemini returns structured JSON. The app rejects malformed, duplicate and ambiguous questions.
4. Rejected questions are replaced in up to three extra rounds.
5. A person reviews the set before starting or sharing it.

This uses a hosted model (`gemini-helium` by default, set by `GEMINI_MODEL`). It is **not** a custom-trained LLM. Training one needs a labelled question bank and a separate budget.

## Skill level

`new = current + (score - current) x n / (n + 10)`, where `n` is the number of questions. Five questions move the level by a third of the difference; 100 questions move it by about 90%. A poor result can lower the level.

## Who owns what

| Step | Owner |
|---|---|
| Extract text, draft questions, remove duplicates, mark tests | Agent |
| **Checkpoint:** check questions and answers before an official test | Trainer |
| Gemini key, budget and daily limit | Human admin |
| Merge, deploy, database credentials | Human admin |

## Measures

| Metric | How | Target |
|---|---|---|
| Fulfilment | questions delivered / requested | 95% on documents over 20 pages |
| Question quality | share a trainer accepts unedited, sample of 50 | 85% |
| Completion | attempts / quizzes generated | Baseline first |

Targets are proposals. None has been measured on live use yet.

## Not included

Scanned PDFs (no OCR), Word and PowerPoint files, live iGOT integration, live data on the Analytics page, password reset by email, login rate limiting.

## Risks

- **Wrong AI answers.** Structure is validated, facts are not. The trainer checkpoint covers this.
- **Confidential documents.** With an AI key, document text goes to Google. On Gemini's free tier Google may use it to improve its products. Use the paid tier or the no-AI mode for restricted material.
- **Certificate removed.** The old printout looked like an official MoSPI certificate with a random verification number. It is now a plain result printout. Add a real certificate only with written permission.
