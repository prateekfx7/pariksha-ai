# PRD: Pariksha AI v3

Date: 30 December 2026. Status: built locally, waiting for owner review.

## Problem

Officers in India's Official Statistical System have no personal path from a skill gap to the right course.

1. **No visibility.** Nobody measures real skill gaps, so training stays generic.
2. **Manual discovery.** iGOT Karmayogi lists 7,251 courses (its website, 30 December 2026). The officer must find the right one.
3. **Handwritten quizzes.** Trainers write questions by hand from PDFs and slides.
4. **Untracked decay.** Nobody knows which skills need a refresh.

## Goal

An officer signs in, takes one test, sees the gaps against the target for their role, and opens matching iGOT courses. Later tests keep the levels current.

## Users

- **Officer:** takes tests, sees gaps, opens courses.
- **Trainer:** turns a manual or circular into a question set and checks it before use.

## Requirements

| # | Requirement | Accepted when |
|---|---|---|
| R1 | Landing page states the problem | It leads with skill gaps, has its own design built on the gap chart, and works at 390 px and 1440 px |
| R2 | Pariksha ID | Google or email sign-in creates one account with an ID; there is no demo mode |
| R3 | Test comes first | A new officer sees the competency test before anything else |
| R4 | Competency test | 30 questions, five per skill; answers never reach the browser before marking; one test per 30 days |
| R5 | Courses unlock after the test | Saving a course before the test returns 403; courses are grouped by largest gap |
| R6 | Real course list | Every course exists on iGOT and links to its page there |
| R7 | Analytics | Shows score per test, results by difficulty, gaps and skill freshness, all from the officer's own tests |
| R8 | Up to 100 questions from a PDF | A long enough PDF gives exactly 100 distinct questions; a short one says how many it gave |
| R9 | Server-side marking | Scores and levels are calculated on the server |
| R10 | Privacy between officers | Requests for another account's test return 404 |
| R11 | Spend control | The shared AI key needs a signed-in officer and has a daily limit |

## How generation works

1. The browser extracts the PDF text. The file itself is not uploaded.
2. The request is split into batches of 10, each covering a different part of the document.
3. The model returns structured JSON. The app rejects malformed, duplicate and ambiguous questions.
4. Rejected questions are replaced in up to three extra rounds.
5. A person reviews the set before starting or sharing it.

This uses hosted models: free ones through OpenRouter, or Google Gemini. It is **not** a custom-trained LLM. Training one needs a labelled question bank and a separate budget.

## Skill level

The competency test sets each level directly. Easy, medium and hard questions carry 1, 2 and 3 marks.

Later tests move the level: `new = current + (score - current) x n / (n + 10)`, where `n` is the number of questions. A poor result can lower it.

A level is up to date for 90 days after a test, getting old until 180 days, and then needs a new test. These periods are our own choice.

## Who owns what

| Step | Owner |
|---|---|
| Mark tests, rank gaps, draft questions, refresh the course list | Agent |
| **Checkpoint:** check questions and answers before an official test | Trainer |
| **Checkpoint:** match courses to skills and approve role targets | Subject expert |
| Google and AI credentials, budget, deploy | Human admin |

## Measures

| Metric | How | Target |
|---|---|---|
| Test completion | competency tests finished / Pariksha IDs created | 70% |
| Course follow-through | officers who save a course / officers tested | Baseline first |
| Gap closed | change in level between two tests of the same skill | Baseline first |
| Fulfilment | questions delivered / requested | 95% on documents over 20 pages |
| Question quality | share a trainer accepts unedited, sample of 50 | 85% |

Targets are proposals. None has been measured on live use yet.

## Not included

A live iGOT connection or course completion data (needs access from iGOT), Parichay sign-in, a department view for training leads, scanned PDFs, Word and PowerPoint files, video, password reset by email, sign-in rate limiting.

## Risks

- **Few matching courses.** The public iGOT list has 110 courses, and few cover statistics. Access to the full catalogue would fix this.
- **Unreviewed competency test.** We wrote the 30 questions and the role targets. A subject expert should approve them before official use.
- **Wrong AI answers.** Structure is validated, facts are not. The trainer checkpoint covers this.
- **Confidential documents.** With an AI key, document text goes to OpenRouter and the model's provider, or to Google. Free models may store it or train on it. Use the no-AI mode for restricted material.
- **Certificate removed.** The old printout looked like an official MoSPI certificate with a random verification number. It is now a plain result printout. Add a real certificate only with written permission.

## Added on 31 December 2026

- **Two account types.** Officers take tests and close gaps. Trainers make tests, share them by code and see results.
- **New officer dashboard.** Opens after the competency test: role readiness, courses for the biggest gaps, a calendar of real dates and an assistant.
- **Questions from a link.** A public paper or article works as well as a PDF.
- **PDF download.** Question paper, or paper with answer key and explanations, grouped by difficulty.
- **Assistant.** Gets the user's role, scores, test titles and course names. It never gets their name, email or Pariksha ID.

Who owns what: AI drafts questions, a trainer checks them before sharing, and a person decides anything official that follows from a score.
- **Practice from mistakes.** Measure: share of repeated questions answered correctly on the second try.
- **Department view.** Averages only, hidden below 5 officers. Measure: departments with a falling average gap.
- **Certificate.** Opens when all six targets are met. Measure: officers who reach it.
- **Reminders.** Written and sent by the trainer, shown on the officer's dashboard. Measure: share of shared tests finished by the due date.
