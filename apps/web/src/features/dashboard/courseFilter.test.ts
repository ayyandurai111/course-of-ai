import { describe, expect, it } from "vitest";
import type { CourseStatus } from "../../lib/api";
import { ALL, filterCourses } from "./courseFilter";

const course = (
  id: string,
  title: string,
  category: string,
  lesson = "",
): CourseStatus =>
  ({
    id,
    title,
    category,
    description: "",
    highlights: [],
    trialLessons: [],
    lessons: lesson ? [{ number: 1, title: lesson }] : [],
  }) as unknown as CourseStatus;

const categories = [
  { id: "developer", name: "Developer" },
  { id: "professional", name: "Professional" },
];
const courses = [
  course("a", "Agent Skills", "developer"),
  course("b", "RAG Systems", "developer", "Chunking your documents"),
  course("c", "AI for HR Professionals", "professional"),
];
const ids = (active: string, query: string) =>
  filterCourses(courses, categories, active, query).shown.map((c) => c.id);

describe("dashboard category tabs and search", () => {
  it("shows everything with no search", () => {
    expect(ids(ALL, "  ")).toEqual(["a", "b", "c"]);
    expect(ids("professional", "")).toEqual(["c"]);
  });
  it("matches all words, in any order and any case", () => {
    expect(ids(ALL, "SKILL agent")).toEqual(["a"]);
    expect(ids(ALL, "agent rag")).toEqual([]);
  });
  it("finds a course by a lesson title or its category", () => {
    expect(ids(ALL, "chunking")).toEqual(["b"]);
    expect(ids(ALL, "developer")).toEqual(["a", "b"]);
  });
  it("counts matches per category, whichever tab is open", () => {
    const r = filterCourses(courses, categories, "professional", "systems");
    expect(r.shown).toEqual([]);
    expect(r.total).toBe(1);
    expect(r.counts).toEqual({ developer: 1 });
  });
});
