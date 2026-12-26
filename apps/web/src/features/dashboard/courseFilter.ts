// The dashboard's category tabs and search box. Pure, so it can be tested without a page.
import type { CourseCategory, CourseStatus } from "../../lib/api";

export const ALL = "all";

/** Everything a learner might type to find a course. */
function haystack(course: CourseStatus, categoryName: string): string {
  return [
    course.title,
    course.description,
    categoryName,
    ...(course.highlights ?? []),
    ...course.trialLessons,
    ...course.lessons.map((l) => l.title),
  ]
    .join(" ")
    .toLowerCase();
}

export function filterCourses(
  courses: CourseStatus[],
  categories: CourseCategory[],
  active: string,
  query: string,
) {
  // Every word must appear somewhere, in any order: "agent skill" finds "Agent Skills".
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const names = new Map(categories.map((c) => [c.id, c.name]));
  const found = courses.filter((course) => {
    const text = haystack(course, names.get(course.category) ?? "");
    return words.every((w) => text.includes(w));
  });
  // The numbers on the tabs follow the search, so a learner sees where the matches are.
  const counts: Record<string, number> = {};
  for (const c of found) counts[c.category] = (counts[c.category] ?? 0) + 1;
  const shown =
    active === ALL ? found : found.filter((c) => c.category === active);
  return { shown, counts, total: found.length };
}
