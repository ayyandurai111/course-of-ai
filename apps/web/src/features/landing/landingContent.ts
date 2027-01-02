// The words on the landing page, kept apart from the scroll animation that shows them.
// Edit text here; change when a scene appears in ScrollStory.tsx (data-w) and storyTimeline.ts.

export const FEATURES = [
  {
    title: "A teacher that is only yours",
    text: "It learns your goal and level, explains in plain words, goes at your speed, and answers every question at any hour. Ask in your own language too.",
  },
  {
    title: "You think first",
    text: "Each lesson starts with a real problem. You guess first, then see the solution and try it yourself.",
  },
  {
    title: "Practice in every lesson",
    text: "AI engineers run short code and fix it. Office workers practise real work tasks. ML learners work the maths.",
  },
  {
    title: "Lives inside the AI app you use",
    text: "Claude and ChatGPT are recommended, and other apps that support MCP also work. No keys to copy.",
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
  ["Practice", "Watch or read", "Guess, try and fix"],
  ["Stays current", "Out of date within months", "Updated as AI changes"],
  ["You finish with", "Notes and a certificate", "Practice you did yourself"],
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
  "You learn best by trying things yourself.",
  "You want a teacher that goes at your pace, in your language.",
  "You want to keep up as AI changes.",
];
export const NOT_IDEAL = [
  "You want an AI to do the work for you.",
  "You want a fixed syllabus that never changes.",
  "You want a certificate at the end.",
];
export const YOU_NEED = [
  "A free account here.",
  "Claude or ChatGPT (recommended) for AI teaching. Visual lessons need no AI app.",
  "For AI Engineer code: Python 3 on your computer.",
];

export const FAQ: [string, string][] = [
  [
    "Do I need an AI app?",
    "Only for AI teaching. You can also learn with the visual lessons on this website, alone or in group study.",
  ],
  [
    "Can I share my plan?",
    "A plan with more than one seat can be shared: the buyer adds people by email, and they can study together. The price page shows the seats of each plan.",
  ],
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
