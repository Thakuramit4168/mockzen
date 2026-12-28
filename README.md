# Mockzen

Timed mock tests for SBI PO and SBI Clerk (prelims and mains), checked against last year's cut-off. Clearing a full mock unlocks a practice interview with an AI panel.

## Run it

```bash
npm install
cp .env.example .env.local
npm run dev
```

The mocks, timer, scoring and solutions need no keys. These variables turn on the rest:

| Variable | Needed for |
| --- | --- |
| `ANTHROPIC_API_KEY` | AI interview, interview report and descriptive marking. On your own machine you can use `ant auth login` instead ([ant CLI](https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart)). |
| `MOCKZEN_SECRET` | Signing results, so that only a real pass opens the interview. Required in production; any long random string. |

## Where things are

| Path | What it holds |
| --- | --- |
| `src/lib/exams.ts` | Sections, marks, timings and cut-offs. **Check this against each year's SBI notification.** |
| `src/lib/questions/` | Quant and reasoning generators, and the written English and awareness questions |
| `src/lib/paper-core.ts` | Builds and grades papers |
| `src/app/api/` | Grading, interview, report and descriptive marking |
| `src/components/ExamRunner.tsx` | The exam screen and its clock |

Papers are generated from a fixed seed, so the server can rebuild a paper to grade it. Answers and solutions reach the browser only after submission.

## Limits

- Questions are original and follow the published pattern. They are not past papers.
- Awareness covers static banking topics. Current affairs need regular new questions in `src/lib/questions/awareness.ts`.
- Cut-offs were reported by coaching portals, and PO mains is scaled to the objective marks.
- There are no accounts. Attempts are stored in the candidate's browser.
- The cap on AI calls is counted in one server's memory. Use a shared store if you run several servers.
