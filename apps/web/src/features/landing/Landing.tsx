import { useEffect, useState } from "react";
import { getPublicCourses } from "../../lib/api";
import type { PublicCourse } from "../../lib/api";
import ScrollStory from "./ScrollStory";

// The home page for visitors: the scroll story (see ScrollStory.tsx). It shows the real published courses,
// so the list is loaded here and handed down.
export default function Landing() {
  const [courses, setCourses] = useState<PublicCourse[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getPublicCourses()
      .then(setCourses)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <main className="story-main" id="top">
      <ScrollStory courses={courses} error={error} />
    </main>
  );
}
