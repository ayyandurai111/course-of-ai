import { useEffect, useRef, useState } from "react";

// Thumbnails live in public/course-thumbnails/<course-id>.webp.
// To give another course a thumbnail, add a file named after its id. No image, no gap.
// While the picture downloads, a shimmering placeholder of the same size holds its place.
export default function CourseThumb({
  courseId,
  title,
}: {
  courseId: string;
  title: string;
}) {
  const [missing, setMissing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // A cached image can finish before React is listening for onLoad.
  useEffect(() => {
    if (img.current?.complete && img.current.naturalWidth > 0) setLoaded(true);
  }, []);
  if (missing) return null;
  return (
    <img
      ref={img}
      className={`thumb${loaded ? "" : " loading"}`}
      src={`/course-thumbnails/${encodeURIComponent(courseId)}.webp?v=${__THUMB_VERSIONS__[courseId] ?? ""}`}
      alt={`${title} course thumbnail`}
      width={900}
      height={507}
      loading="lazy"
      onLoad={() => setLoaded(true)}
      onError={() => setMissing(true)}
    />
  );
}
