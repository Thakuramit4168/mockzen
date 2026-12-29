# Mockzen

Timed mock tests for SBI PO and SBI Clerk (prelims and mains), checked against last year's cut-off, plus mocks that teachers write themselves.

- **Candidates** sit Mockzen's papers or open a teacher's mock with its code, see solutions and weak topics, and keep every result. Clearing one of Mockzen's full mocks unlocks a practice interview with an AI panel.
- **Teachers** build mocks by typing questions, pasting rows from Excel, or generating quant and reasoning sets. They share a six-character code and see scores, ranks and the hardest questions.

## Run it

```bash
npm install
cp .env.example .env.local
npm run dev
```

`npm run dev` needs no database setup: it keeps accounts, mocks and results in a local database in `.data/`. Delete that folder to start again from nothing.

| Variable | Needed for |
| --- | --- |
| `DATABASE_URL` | A Postgres address. Required in production. The tables are created on first use. `NETLIFY_DB_URL` and `NETLIFY_DATABASE_URL` are read too. |
| `ANTHROPIC_API_KEY` | AI interview, interview report and descriptive marking. On your own machine you can use `ant auth login` instead ([ant CLI](https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart)). |

## Where things are

| Path | What it holds |
| --- | --- |
| `src/lib/exams.ts` | Sections, marks, timings and cut-offs. **Check this against each year's SBI notification.** |
| `src/lib/questions/` | Quant and reasoning generators, and the written English and awareness questions |
| `src/lib/paper-core.ts` | Builds and grades papers |
| `src/lib/db.ts` | Database connection and tables |
| `src/lib/auth.ts` | Passwords, sessions and roles |
| `src/lib/mock.ts`, `src/lib/import-questions.ts` | Rules for teacher mocks, and the spreadsheet import |
| `src/app/api/` | Accounts, mocks, starting, grading and AI calls |
| `src/components/ExamRunner.tsx` | The exam screen and its clock |
| `src/components/MockEditor.tsx` | The teacher's editor |
| `src/components/KeyStage.tsx`, `src/lib/key-shapes.ts` | The 3D keys and the shapes they build |
| `src/app/globals.css` | Colours, heading sizes, buttons and the `panel` container that every page shares |

Mockzen's papers are generated from a fixed seed, so the server can rebuild a paper to grade it. Teacher mocks send their questions only after a student starts. Answers and solutions reach the browser only after submission.

## Limits

- Anyone can sign up as a teacher, and mocks listed in the public library are not reviewed.
- Email addresses are not verified and there is no password reset, because the app sends no email.
- Teacher questions are text only. Images are not supported.
- An unfinished test is kept in the browser it was started in, so it cannot be resumed on another device.
- Mockzen's own questions are original and follow the published pattern. They are not past papers.
- Awareness covers static banking topics. Current affairs need regular new questions in `src/lib/questions/awareness.ts`.
- Cut-offs were reported by coaching portals, and PO mains is scaled to the objective marks.
