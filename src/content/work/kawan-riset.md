---
title: Kawan Riset
summary: A web app that takes students from survey questionnaire to the written results chapter (Bab IV) in three steps.
category: Web App
year: 2026
role: Design & development
stack: [Vite, PWA, Vercel]
url: https://kawan-riset.vercel.app/
cover: /covers/kawan-riset.png?v=3
featured: true
order: 2
---
Kawan Riset is built for students writing a thesis. It covers the part after the research design: collecting survey answers, running the statistics, and turning the output into the narrative for Bab IV.

## Three steps
1. **Questionnaire.** Write the survey questions, then share a link with respondents. Answers come back into the app, and the project can be exported to Excel.
2. **Process data.** Run validity, reliability and regression tests on the responses, or upload an existing Excel or CSV file if the data is already collected.
3. **Narrative.** Turn the results into the written discussion for the results chapter.

## What I built
- The three-step flow, with two starting points: build a questionnaire from scratch, or start from a data file.
- A dashboard that lists work in progress, with the number of variables, questions and responses per project.
- Account sign-in with Google email, plus an admin area for monitoring activity.
- A built-in guide, and an installable PWA deployed on Vercel.
