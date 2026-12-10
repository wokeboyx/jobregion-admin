import { useSyncExternalStore } from "react"

/**
 * Jobs Region Pro price as the app sells it: one monthly price, and a yearly plan that takes a discount off twelve
 * months. The feature lists are what the app shows on the Pro screen, one list for each side. Kept for the session so
 * the Members tab reads the same prices.
 */
export interface ProPricing {
  monthly: number
  yearlyDiscount: number
  seekerFeatures: string[]
  employerFeatures: string[]
}

export const DEFAULT_PRICING: ProPricing = {
  monthly: 5000,
  yearlyDiscount: 20,
  seekerFeatures: [
    "Hide banner ads (a neater, ad-free app)",
    "Get recommended to employers without applying",
    "Apply for jobs that aren't open to everyone yet",
    "Personalised job alerts and deadline reminders",
  ],
  employerFeatures: ["Unlimited recommended job seekers without posting a job", "Hide banner ads"],
}

let pricing = DEFAULT_PRICING
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function setPricing(next: ProPricing) {
  pricing = next
  listeners.forEach((l) => l())
}

export function usePricing() {
  return useSyncExternalStore(subscribe, () => pricing)
}

/** Yearly price per month and billed once a year, rounded to the nearest naira. */
export function yearlyPrices(p: Pick<ProPricing, "monthly" | "yearlyDiscount">) {
  const perMonth = Math.round(p.monthly * (1 - p.yearlyDiscount / 100))
  return { perMonth, billed: perMonth * 12, saved: p.monthly * 12 - perMonth * 12 }
}
