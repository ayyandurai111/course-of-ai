# Admin panel

The admin panel is at `/admin`. It is for you and your team. It shows how learners are doing and lets you give, revoke and restore access and publish or unpublish courses.

## How to become an admin

1. Sign up on the website with the email you want to use, and confirm that email address.
2. Add the email to the `ADMIN_EMAILS` secret (comma-separated list) and send it:

       # in .env
       ADMIN_EMAILS=you@example.com,partner@example.com
       npx wrangler pages secret put ADMIN_EMAILS

3. Open `/admin`. If you are not on the list, or the email is not confirmed, you are sent back to your courses, and the server refuses the data anyway.

## What each tab does

**Overview**

- Seven numbers: total learners (every account), new learners in 7 and 30 days, learners active in 7 days, active enrollments, course completions, and average progress.
- Two bar charts for the last 30 days: sign-ups per day and enrollments per day (UTC days).
- "Enrolled but never started": have access, never opened a lesson (oldest first).
- "Quiet for 14+ days": started, not finished, and no activity for 14 days or more.
- Each list shows 20 people and says how many there are in all. Click an email to open that learner.

**Learners**

- Search by email, and filter by course, access (active or revoked) and progress (not started, in progress, finished).
- Sort by joined date, last active or progress. 25 learners per page; the paging is done on the server.
- Click an email to open the learner panel: email, joined date, last sign-in, progress in each course, where they stopped (lesson and step), and their goal.
- In the panel: **Revoke access**, **Restore access**, and **Give access** to a course they are not in (the enrollment source is `manual`). Each one asks you to confirm first. Progress is kept when access is revoked and restored.
- **Download CSV** saves the whole filtered list (not just the page): one row per learner and course. It works with the filters on screen.

When a course filter is on, the status and progress filters look only at that course. Without a course filter they look at all of the learner's courses: "active" means at least one active enrollment, "revoked" means revoked and none active, "finished" means every active course is finished, "not started" means none of them has any activity.

**Courses**

- Per course: enrolled, finished, average progress, completion rate, and the lesson funnel with drop-off. Only active enrollments count.
- **Publish / Unpublish.** Unpublishing hides the course from visitors. Learners already enrolled keep it. Unpublishing asks you to confirm.

**Activity**

- Recent events: sign-ups, enrollments and finished lessons (latest 50).
- Admin audit log: which admin did what, when, to which learner or course (latest 50). Every grant, revoke, restore, publish and unpublish is in it.

## What an admin can and cannot do

- You cannot revoke your own access.
- You cannot see or edit lesson text here. Lessons live in `courses/` and go up with `npm run courses:push`.
- There are no payments or revenue figures (there is no payment gateway).
- No email is sent.

## Scale limit

The panel reads accounts from our own `users` table (filled when learners sign in), **up to 10,000 accounts**. It reads the enrollment, progress and goal tables in full (a few big D1 queries) and works the numbers out in the function. That is fast for a few thousand learners and slower as it grows; at 10,000 learners of a 14-lesson course the progress table has over 100,000 rows, so expect a few seconds per load.

If there are more than 10,000 accounts, the overview and the learner list show a warning and only count the first 10,000. To go further, move the counting into SQL queries (GROUP BY) in D1.

## Deploying

    npm run db:migrate        # creates the tables, including admin_audit
    npm run deploy            # site + functions

The website needs no new settings.

## For developers

- Server code: `server/admin.ts` (the logic), `server/csv.ts` and `server/dates.ts` (pure helpers), and the `admin_*` routes in `server/account.ts`.
- Actions: `admin_overview`, `admin_learners`, `admin_learner`, `admin_set_access`, `admin_set_published`, `admin_activity`, `admin_export_learners`. The old `admin_stats` is gone.
- Website: `apps/web/src/features/admin/` (`Admin.tsx` has the tabs; the other files are one component each). Styles are in the "ADMIN PANEL" section of `globals.css`.
- The CSV download is a Blob link, so the Content-Security-Policy is unchanged.

## Prices: India in rupees, everyone else in dollars (Orders & prices tab)

Each course has exactly **two prices**:

- **India** (₹, INR): what visitors from India pay. Leave it empty and India pays the dollar price. **Remove** clears it.
- **All other countries** ($, USD): what every other country pays. This is the course's default price.

Type the price as the learner pays it (499 means ₹499, 19.99 means $19.99) and press Save. The visitor never picks: the server uses the country Cloudflare sees.

- The India price cannot be 0. To make a course free outside India, set the dollar price to 0.
- If you change an existing price to 5 times more, 5 times less, or another currency, the screen asks "Is that right?" first. This stops typing 4.99 instead of 499.
- Every change is in the Activity tab's audit log (for example `IN: 299.00 INR → 349.00 INR`).
- If a red note says country prices are not set up, run `npm run db:migrate` and reload.
- Orders show the buyer's country.

## Course access period (6 months or 1 year)

In **Admin > Orders & prices**, under each course's two prices, there is an **Access period** switch with two choices: **6 months** or **1 year**
(new courses start at 1 year). It decides how long a learner keeps the course after getting it.

- The end date is fixed when the learner buys, enrolls, or is granted access: start date plus the course's period at
  that moment. Changing the period later only affects **new** enrollments; nobody's existing end date moves.
- Enrollments made before this feature existed have no end date and never expire.
- The course turns off at the exact end time, on the website and in the learner's AI app (it is checked on every
  request, so no scheduled job is needed). Progress is kept, the free trial lessons stay open, and the learner can
  buy the course again from the dashboard (**Renew access**), which starts a new period.
- Learners only see the period on their dashboard course card (end date, time left, and a red warning in the last
  30 days). Admins see "Expired" and the end date in the learner panel; expired learners are not counted as active.
- An admin grant gives a full new period. Restoring revoked access keeps the original end date, or starts a new
  period if that date has already passed.

**Deploying:** run `npm run db:migrate` once (it adds migration `0005_course_duration.sql`). Until it has run, the
switch shows an error telling you to do so.
