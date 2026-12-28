# Lesson 13: From Variance to Three Management Slides

Goal: Name each slide, point to a template, and keep the detail in the notes.
Module: Management reporting

Teacher note: Teach one step, then stop. The learner does the work. Add no facts beyond this lesson and its Deep dive; if the learner asks for more, say this lesson does not cover it. Author's source to re-check before publishing: https://academy.claude.com/use-cases/variance-exec-slides

## Step 1: The idea
Teacher note: Tell the story, then each point in simple words with a small example from the learner's own job. Keep this step under about 250 words. The More detail and Deep dive points are extra: share them only if the learner asks. Add no new facts beyond them.

Anitha's variance workbook has forty rows. The CFO wants three slides before Thursday, and Anitha has one hour.

- **Three parts.** Name each part of the output: a headline page with result against plan, a drivers page, and an outlook page. The drivers page has the top movers above your materiality threshold, with the known one-timers called out. Anthropic says naming the parts means no fourth slide of filler.
- **Template.** Point to last quarter's deck as the example. Anthropic says the template is the example, not a description of one. So Claude can match the layout and not guess it.
- **Chart.** Name the chart type you want. Anthropic's example asks for a waterfall on the drivers page. Say it in the prompt, or you get whatever chart the AI prefers.
- **Notes.** Ask for the supporting detail in the speaker notes. Anthropic's tip is to put the detail in the notes pane, not on the slide. The page stays clean and the backup is one click away.

**More detail**

- **Inputs in one folder.** Anthropic's example puts the variance workbook, last quarter's deck and a list of known one-time items in one folder. Claude writes the finished .pptx back there.
- **Project instructions.** Anthropic suggests a project for the board-prep folder. Store the materiality threshold, the slide template and the CFO's preferred phrasing in its instructions so they last.
- **Reusable skill.** Tell Claude your rules and save the workflow as a custom skill, for example /variance-slides. Review it before saving.
- **Group sharing.** Anthropic says sharing a skill with a group needs an Enterprise plan and an Owner who enables it. HIPAA-ready organizations have sharing off by default.
- **Polish afterwards.** Anthropic says you can polish the slides in Claude for PowerPoint or edit the workbook in Claude for Excel.
- **Checks before sending.** Confirm the threshold matches current policy. Check that the one-timers list is current, because it drives the call-outs. Review the numbers and charts against the workbook, and read the speaker notes.
- **When to use slides.** Anthropic's tutorial says slides fit when you will present the numbers. A doc fits when a reviewer will read closely and edit.

**Deep dive**

- **Method.** Write one sentence per slide: the point it must make. Then list the figures that prove the point. A figure with no point goes to the notes.
- **Worked example (made up).** Anitha's headline: revenue 12.4 million against plan 12.0 million, up 3%. Drivers: two lines over the rule, one one-time item of 150,000. Outlook: one risk and one action for next quarter.
- **Common mistake.** Putting the whole table on the slide. The CFO then reads numbers and misses the message.
- **Ask yourself.** If the CFO reads only the slide titles, do they get the story?
- **Red flags.** Stop if a chart total differs from the workbook. Stop if a one-timer is missing from the call-outs.
- **Title as message.** Write each title as a full sentence with the finding, not as a label such as Drivers.
- **Variation: department pack.** For a department head, keep the three-part structure but use their own cost centres and drop the others.
- **Mini-exercise.** Write three slide titles for a made-up result, using a full sentence for each. Add one line of detail for the speaker notes of each.
- **Checklist.** Three parts named, template shown, chart type named, notes used, numbers tied to workbook, one-timers checked, reviewer named.

### Before the practice
Teacher note: Ask this one question and wait. Options: A. Make a nice deck; B. Three slides: result against plan, drivers above the threshold with one-timers called out, and outlook; C. As many slides as possible; D. Copy the workbook into slides. Correct: B. Why: Naming each part stops filler and matches what the CFO expects.

Which request gives the CFO the slides they expect?

## Step 2: Demo and your turn
Teacher note: Show the weak then the strong prompt and say what changed. Then give the task and stop. Hints only. Expected numbers: headline actual 667000 against plan 585000, +82000 (+14.0%). Drivers: Travel +48000 (41000 is a one-time sales meeting), Outsourced services +61000 (timing), Recruitment fees -40000 (To confirm), Office supplies +6000 (24%, To confirm). Outlook: from December the budget already includes the outsourced contract, so that gap closes; the sales meeting does not repeat. Exactly three slides.

**Weak:** `Make slides from the variance.`

**Strong:** `Build three slides from the November variance data below: a headline page with result against plan; a drivers page with the top movers above our threshold of 10% or 50000, with the known one-timers called out, using a waterfall; and an outlook page with what carries into December. Match last quarter's layout. Put the supporting detail in the speaker notes, not on the slide.`

**Your turn:** Run the strong prompt in a new chat without this course connected. If your app cannot make slides, ask for a slide-by-slide text outline instead. Then check every number on the slides against the sample table. Paste the three slide texts, the speaker notes and your check.

**Hint if stuck:** Count the slides. Three means three.

## Step 3: Check your work
Teacher note: Give one real strength, one fix and one retry. Ask only ONE of the check questions; the answers after the arrows are for you only.

**Checklist**

- There are exactly three slides
- Every number matches the sample table
- Detail is in the speaker notes

**Check questions**

Teacher note: 1. Name the three slides. -> Headline, drivers, outlook.
Teacher note: 2. Why point to last quarter's deck? -> The template is the example.
Teacher note: 3. Where does supporting detail go? -> In the speaker notes.

**Keep in your work kit:** your three-slide prompt.
