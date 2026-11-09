// What a visitor pays. ONE place decides it, and everything uses it: the public course list, the course page,
// the dashboard, the free "enroll" door and the checkout. So the price shown and the price charged cannot differ.
//
// The rule: a course has a default price (courses.price_cents + courses.currency). If the course also has a row
// in course_prices for the visitor's country, that row wins. The country is decided on the server
// (countries.ts), never by the browser.
import { db } from "./db.ts";

export type Money = {
  /** Smallest unit (paise for INR). 0 means free. */
  priceCents: number;
  /** Upper case, like "INR". */
  currency: string;
  /** The country whose special price applies, or null when the default price applies. */
  country: string | null;
};

type Base = { id: string; price_cents: number; currency: string };
type Override = { price_cents: number; currency: string };

export class PriceLookupError extends Error {}

// The special prices of ONE country, for every course, in a single query.
// A failed read throws. Callers that only DISPLAY a price can catch it and show the default price; callers that
// CHARGE or unlock a course must not guess, so they let it fail.
export async function countryOverrides(country: string): Promise<Map<string, Override>> {
  const found = new Map<string, Override>();
  if (!country) return found;
  const { data, error } = await db
    .from("course_prices")
    .select("course_id, price_cents, currency")
    .eq("country", country);
  if (error) {
    console.error(
      `pricing: could not read course_prices: ${error.message}. If this says "no such table", run: npm run db:migrate`,
    );
    throw new PriceLookupError(error.message);
  }
  for (const r of data ?? [])
    found.set(r.course_id as string, {
      price_cents: r.price_cents as number,
      currency: r.currency as string,
    });
  return found;
}

// The default price, or the country's special price when there is one.
export function priceOf(course: Base, country: string, overrides: Map<string, Override>): Money {
  const special = country ? overrides.get(course.id) : undefined;
  if (special)
    return {
      priceCents: special.price_cents,
      currency: String(special.currency).toUpperCase(),
      country,
    };
  return { priceCents: course.price_cents, currency: String(course.currency).toUpperCase(), country: null };
}

// For screens: if the special prices cannot be read, show the default price instead of breaking the page.
export async function displayOverrides(country: string): Promise<Map<string, Override>> {
  try {
    return await countryOverrides(country);
  } catch {
    return new Map();
  }
}
