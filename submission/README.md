# Claude and ChatGPT directory submission

Checked against the published rules on 27 December 2026. Read both rule pages again before you submit.

- Claude: https://claude.com/docs/connectors/building/submission and https://claude.com/docs/connectors/building/review-criteria
- ChatGPT: https://developers.openai.com/apps-sdk/app-submission-guidelines and https://developers.openai.com/plugins/deploy/submission

## To do before submitting (only you can do these)

- [ ] Deploy (`npm run deploy`).
- [ ] Publish at least one course in **Office Work** and **ML & DL Engineer**. In this repo only `ai-harness-engineering` is published.
- [ ] Make a reviewer account with every course unlocked (admin panel grant) and some progress. It must sign in without 2FA, SMS or email codes. The site has Google sign-in only, so test this from a new device.
- [ ] Check that contact@course-of-ai.com receives mail.
- [ ] ChatGPT: verify your developer or business identity in the OpenAI Platform dashboard. `developerName` must match it.
- [ ] ChatGPT: record a demo video and add its URL when asked.
- [ ] ChatGPT: domain check. `npx wrangler pages secret put OPENAI_APPS_CHALLENGE`, deploy, then verify. Repeat if a plugin gets a new token.
- [ ] Claude: you need a paid Claude plan to submit at https://claude.ai/directory/manage.
- [ ] Add each server as a custom connector in Claude and in ChatGPT and call every tool. Run all test cases.
- [ ] Have the privacy and terms text checked; make sure it matches what you really do.

## ChatGPT upload

Zip the _contents_ of one folder (`plugin.json` at the ZIP root), once per server:

```bash
cd submission/openai/developer && zip -r ../developer.zip .
```

`category` is set to `Education`; pick the closest value if the dashboard does not list it. The files follow the documented fields but have not been validated by the dashboard yet.

## Claude listing (one submission per server)

### Course of AI Developer

- URL: `https://www.course-of-ai.com/developer/mcp`
- One-liner: Step-by-step lessons on building AI agents, taught inside your AI app, with your progress saved.
- Description: Course of AI teaches you to build your own AI agent one lesson at a time. It opens your current lesson, asks a question to check understanding, gives the lesson's reference code, and saves where you stopped so you can continue later. You need a Course of AI account. Some lessons need a plan that includes the course.
- Category: Education (or the closest offered)
- Documentation: https://www.course-of-ai.com/docs/connect
- Privacy policy: https://www.course-of-ai.com/privacy
- Support: contact@course-of-ai.com
- Icon: `submission/openai/developer/assets/logo.png`
- Authentication: OAuth, required; clients register themselves (dynamic client registration)
- Reads and writes: both
- Data: our own API; no health data; no sponsored content
- Use cases: Show my Course of AI courses; Continue my next lesson; What lessons are in my course?

### Course of AI Office Work

- URL: `https://www.course-of-ai.com/professional/mcp`
- One-liner: Practical AI lessons for office work, with exercises and feedback, inside your AI app. No code.
- Description: Course of AI Office Work courses teach office professionals to use AI in their daily work. Each lesson explains one idea, checks it with a question, gives an exercise to try, and reviews your work. Progress is saved. You need a Course of AI account. Some lessons need a plan that includes the course.
- Category: Education (or the closest offered)
- Documentation: https://www.course-of-ai.com/docs/connect
- Privacy policy: https://www.course-of-ai.com/privacy
- Support: contact@course-of-ai.com
- Icon: `submission/openai/founder/assets/logo.png`
- Authentication: OAuth, required; clients register themselves (dynamic client registration)
- Reads and writes: both
- Data: our own API; no health data; no sponsored content
- Use cases: Show my Course of AI courses; Start my next lesson; What will this course teach me?

### Course of AI ML Engineer

- URL: `https://www.course-of-ai.com/ml-dl-engineer/mcp`
- One-liner: Machine learning, deep learning and their maths from zero, in four clear steps per lesson.
- Description: Course of AI ML and DL Engineer courses teach machine learning, deep learning and the maths inside them from zero. Every lesson has four steps: concept, maths, questions and an optional code snippet. Progress is saved. You need a Course of AI account. Some lessons need a plan that includes the course.
- Category: Education (or the closest offered)
- Documentation: https://www.course-of-ai.com/docs/connect
- Privacy policy: https://www.course-of-ai.com/privacy
- Support: contact@course-of-ai.com
- Icon: `submission/openai/ml-engineer/assets/logo.png`
- Authentication: OAuth, required; clients register themselves (dynamic client registration)
- Reads and writes: both
- Data: our own API; no health data; no sponsored content
- Use cases: Show my Course of AI courses; Start my next ML lesson; What lessons are in my course?

## Reviewer instructions (paste into both forms, add the password in the form only)

1. Add the server address above as a connector.
2. On the sign-in page choose Continue with Google and use the reviewer account.
3. Press Allow.
4. Ask: "Show my Course of AI courses".

The server waits a short time between lesson steps (about 20 seconds), so that the learner reads before answering. If a tool says it is too early, reply again after a moment.
