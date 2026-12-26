// The words on the landing page, kept apart from the scroll animation that shows them.
// Edit text here; change when a scene appears in ScrollStory.tsx (data-w) and storyTimeline.ts.

export const FEATURES = [
  {
    title: "A teacher that is only yours",
    text: "It learns your goal and level, explains in plain words, goes at your speed, and answers every question at any hour. Ask in your own language too.",
  },
  {
    title: "Your project, step by step",
    text: "Choose the agent you want to build. Each lesson adds one working piece, so you finish with your own project.",
  },
  {
    title: "Real code on your computer",
    text: "You run it, break it, fix it. The teacher writes the code and explains every part, so you learn what happens and why.",
  },
  {
    title: "Lives inside the AI app you use",
    text: "Connect Claude, Cursor or any app that supports MCP in one click. No keys to copy, nothing new to learn.",
  },
  {
    title: "Remembers where you stopped",
    text: "Close the app, come back next week, say “Continue my course” and pick up at the exact step.",
  },
  {
    title: "Lessons unlock in order",
    text: "Small steps, each one built on the last, so you never get lost or jump ahead without the basics.",
  },
];

export const COMPARE: [string, string, string][] = [
  ["Pace", "Fixed for everyone", "Set by you"],
  ["Questions", "Wait for a forum reply", "Answered right away"],
  ["Practice", "Watch or read", "Run real code"],
  ["Stays current", "Out of date within months", "Updated as AI changes"],
  ["You finish with", "Notes and a certificate", "Your own working project"],
];

// The stages AI has moved through so far. Shown for the whole course, never lesson by lesson.
export const ERAS = [
  { name: "Chatbots", text: "You ask, the model answers." },
  { name: "Tools and MCP", text: "Models start using your apps and data." },
  { name: "Agents", text: "Models plan, act and check their own work." },
  {
    name: "Skills and hooks",
    text: "Agents get reusable know-how and guardrails.",
  },
  {
    name: "What comes next",
    text: "We add it here as soon as it is real.",
    next: true,
  },
];

export const GOOD_FIT = [
  "You learn best by building something of your own.",
  "You want a teacher that goes at your pace, in your language.",
  "You want to keep up as AI changes.",
];
export const NOT_IDEAL = [
  "You only want to watch videos or read.",
  "You want a fixed syllabus that never changes.",
  "You cannot connect an AI app that supports MCP.",
];
export const YOU_NEED = [
  "A free account here.",
  "An AI app that supports MCP, such as Claude or Cursor.",
  "Python 3 on your computer (the first lesson checks this for you).",
];

export const FAQ: [string, string][] = [
  [
    "Do I pay again when a course changes?",
    "No. Updates to a course in your plan are included for as long as your plan lasts. One subscription plan opens many courses.",
  ],
  [
    "What happens to a lesson I already finished?",
    "You can finish it again when you like. Nothing is taken away from you.",
  ],
  [
    "How often do courses change?",
    "Whenever AI moves enough to matter. The date on each course shows when it last changed.",
  ],
];
