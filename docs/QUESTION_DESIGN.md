# Where and how the AI teacher asks questions

Rules live in `server/fiveStage.ts` (question-led courses), `server/mlGuide.ts` and `server/proGuide.ts`.

| Where | Question | If stuck |
|---|---|---|
| Problem | Optional guess from everyday sense, with choices and "not sure" | No hint, go on to the idea |
| Concept | Teach first, then one A-D question about what was just taught | One hint, then explain |
| Code | Explain new lines, then "what will it do?", then run it | Run it and read the output together |
| Break | Say what went wrong, then fix 1-3 lines | Point to line, fill the blank, full answer |
| Wrap | "Why?" in own words | Two choices, then say it for them |

## Why
- Guessing before being taught can help, mostly for what is taught right after, and it needs the answer to follow. Many learners dislike failing it.
  Pan & Carpenter review: https://sc-pan.github.io/pdf/PC_2023.pdf
- An AI that just hands out answers raised practice scores but lowered scores without it; a tutor that gave hints avoided most of the harm (high school maths).
  Bastani et al.: https://papers.ssrn.com/abstract=4895486
- Predict, run, then change code is the PRIMM method for teaching programming:
  https://static.teachcomputing.org/pedagogy/QR11-PRIMM.pdf

This is a design based on that research, not something tested on this site's learners.
