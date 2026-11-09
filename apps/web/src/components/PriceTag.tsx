import { formatMoney } from "../lib/money";

// A small money icon followed by the price ("Free" when the course costs nothing).
export default function PriceTag({ cents, currency }: { cents: number; currency: string }) {
  return (
    <p className="price-tag">
      <svg className="money-icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <rect
          x="2"
          y="6"
          width="20"
          height="12"
          rx="3"
          fill="#86efac"
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle cx="12" cy="12" r="3" fill="#fff" stroke="currentColor" strokeWidth="2" />
        <circle cx="6" cy="12" r="0.9" fill="currentColor" />
        <circle cx="18" cy="12" r="0.9" fill="currentColor" />
      </svg>
      <span>{cents > 0 ? formatMoney(cents, currency) : "Free"}</span>
    </p>
  );
}
