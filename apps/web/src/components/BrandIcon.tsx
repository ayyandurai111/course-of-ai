import type { SimpleIcon } from "simple-icons";

// The official logo of an AI app, drawn from the simple-icons library (https://simpleicons.org).
// The logos belong to their owners. They are shown only to say "this works with that app".
export default function BrandIcon({
  icon,
  size = 18,
  color,
}: {
  icon: SimpleIcon;
  size?: number;
  color?: string;
}) {
  return (
    <svg
      className="brand-icon"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={color ?? `#${icon.hex}`}
      aria-hidden="true"
      focusable="false"
    >
      <path d={icon.path} />
    </svg>
  );
}
