/*
 * Platform numbers for the Analytics page. Mocked: a seeded generator (same numbers on every load) with daily rates
 * that look like a Nigerian jobs marketplace a few years in. Each period also has the period before it, so every
 * figure can show its change.
 */
import { ANCHOR_DATE } from "@/lib/mock-data"

export type Period = "7d" | "30d" | "90d" | "12m"

export const PERIODS: { key: Period; label: string; long: string; days: number }[] = [
  { key: "7d", label: "7 days", long: "previous 7 days", days: 7 },
  { key: "30d", label: "30 days", long: "previous 30 days", days: 30 },
  { key: "90d", label: "90 days", long: "previous 90 days", days: 90 },
  { key: "12m", label: "12 months", long: "previous 12 months", days: 365 },
]

function seeded(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A value now and in the period before. */
export interface Pair {
  now: number
  before: number
}

export interface Bucket {
  label: string
  a: number
  b: number
}

export interface Ranked {
  name: string
  value: number
  before: number
}

export interface Analytics {
  signupsWork: Pair
  signupsHiring: Pair
  signupSeries: Bucket[]
  activeUsers: Pair
  jobsEveryday: Pair
  jobsProfessional: Pair
  jobSeries: Bucket[]
  openToEveryone: Pair
  hiredFromRecommendations: Pair
  interest: Pair
  hires: Pair
  daysToFirstHire: Pair
  proMonthly: Pair
  proYearly: Pair
  promotionsRevenue: Pair
  categories: Ranked[]
  states: Ranked[]
  funnel: { step: string; value: number }[]
}

/** Daily rates now; the period before is a little lower (or higher) by a seeded change. */
const DAILY = {
  signupsWork: 182,
  signupsHiring: 54,
  jobsEveryday: 96,
  jobsProfessional: 29,
  interest: 1460,
  hires: 63,
  proMonthly: 21,
  proYearly: 8,
  promotionsRevenue: 312_000,
}

const ACTIVE: Record<Period, number> = { "7d": 21_480, "30d": 48_920, "90d": 86_310, "12m": 164_200 }

const CATEGORIES = [
  ["Cleaning", 0.17],
  ["Driving & delivery", 0.13],
  ["Tech & IT", 0.11],
  ["Hair & beauty", 0.1],
  ["Plumbing", 0.08],
  ["Electrical", 0.08],
  ["Customer service", 0.07],
  ["Tailoring", 0.06],
] as const

const STATES = [
  ["Lagos", 0.38],
  ["FCT Abuja", 0.16],
  ["Rivers", 0.09],
  ["Oyo", 0.07],
  ["Kano", 0.06],
  ["Enugu", 0.05],
  ["Delta", 0.04],
  ["Ogun", 0.04],
] as const

function bucketsFor(period: Period) {
  const end = new Date(`${ANCHOR_DATE}T00:00:00`)
  const fmt = (d: Date, opts: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-GB", opts)
  if (period === "12m")
    return Array.from({ length: 12 }, (_, i) => {
      const d = new Date(end.getFullYear(), end.getMonth() - 11 + i, 1)
      return { label: fmt(d, { month: "short" }), days: 30.4 }
    })
  if (period === "90d")
    return Array.from({ length: 13 }, (_, i) => {
      const d = new Date(end)
      d.setDate(d.getDate() - (12 - i) * 7)
      return { label: fmt(d, { day: "numeric", month: "short" }), days: 90 / 13 }
    })
  const n = period === "7d" ? 7 : 30
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(end)
    d.setDate(d.getDate() - (n - 1 - i))
    return { label: fmt(d, { day: "numeric", month: "short" }), days: 1 }
  })
}

const cache = new Map<Period, Analytics>()

export function analyticsFor(period: Period): Analytics {
  const hit = cache.get(period)
  if (hit) return hit
  const days = PERIODS.find((p) => p.key === period)!.days
  const rand = seeded(days * 7919)
  // Growth is stronger over longer periods; a few figures dip so the page isn't all green.
  const pair = (daily: number, growth = 0.04 + rand() * 0.16): Pair => {
    const now = Math.round(daily * days * (0.94 + rand() * 0.12))
    return { now, before: Math.round(now / (1 + growth * (period === "12m" ? 3 : period === "90d" ? 1.6 : 1))) }
  }

  const signupsWork = pair(DAILY.signupsWork)
  const signupsHiring = pair(DAILY.signupsHiring)
  const jobsEveryday = pair(DAILY.jobsEveryday)
  const jobsProfessional = pair(DAILY.jobsProfessional, 0.18)
  const jobsNow = jobsEveryday.now + jobsProfessional.now
  const jobsBefore = jobsEveryday.before + jobsProfessional.before
  const hires = pair(DAILY.hires)
  const interest = pair(DAILY.interest)

  const split = (total: number, share: number, wobble: number) => Math.round(total * (share + (rand() - 0.5) * wobble))
  const series = (aTotal: number, bTotal: number): Bucket[] => {
    const bs = bucketsFor(period)
    const weights = bs.map((_, i) => 0.8 + rand() * 0.4 + (i / bs.length) * 0.25)
    const sum = weights.reduce((s, w) => s + w, 0)
    return bs.map((b, i) => ({ label: b.label, a: Math.round((aTotal * weights[i]) / sum), b: Math.round((bTotal * weights[i] * (0.9 + rand() * 0.2)) / sum) }))
  }

  const ranked = (list: readonly (readonly [string, number])[], total: Pair): Ranked[] =>
    list
      .map(([name, share]) => {
        const s = share * (0.9 + rand() * 0.2)
        return { name, value: Math.round(total.now * s), before: Math.round(total.before * s * (0.85 + rand() * 0.25)) }
      })
      .sort((x, y) => y.value - x.value)

  const visits = Math.round((signupsWork.now + signupsHiring.now) * (13 + rand() * 3))
  const signedUp = signupsWork.now + signupsHiring.now
  const complete = Math.round(signedUp * 0.71)
  const acted = Math.round(complete * 0.58)

  const data: Analytics = {
    signupsWork,
    signupsHiring,
    signupSeries: series(signupsWork.now, signupsHiring.now),
    activeUsers: { now: ACTIVE[period], before: Math.round(ACTIVE[period] / (1.06 + rand() * 0.08)) },
    jobsEveryday,
    jobsProfessional,
    jobSeries: series(jobsEveryday.now, jobsProfessional.now),
    openToEveryone: { now: split(jobsNow, 0.62, 0.04), before: split(jobsBefore, 0.66, 0.04) },
    hiredFromRecommendations: { now: split(hires.now, 0.31, 0.04), before: split(hires.before, 0.24, 0.04) },
    interest,
    hires,
    daysToFirstHire: { now: Math.round((3.4 + rand() * 0.8) * 10) / 10, before: Math.round((4.1 + rand() * 0.9) * 10) / 10 },
    proMonthly: pair(DAILY.proMonthly),
    proYearly: pair(DAILY.proYearly, 0.32),
    promotionsRevenue: pair(DAILY.promotionsRevenue, -0.03 + rand() * 0.1),
    categories: ranked(CATEGORIES, { now: jobsNow, before: jobsBefore }),
    states: ranked(STATES, { now: signedUp, before: signupsWork.before + signupsHiring.before }),
    funnel: [
      { step: "Visited the site or app", value: visits },
      { step: "Signed up", value: signedUp },
      { step: "Finished a profile", value: complete },
      { step: "Applied or posted a job", value: acted },
      { step: "Hired or got hired", value: Math.round(Math.min(acted * 0.36, hires.now * 1.9)) },
    ],
  }
  cache.set(period, data)
  return data
}

/** Percentage change, or null when there's nothing to compare against. */
export function change(p: Pair) {
  if (!p.before) return null
  return ((p.now - p.before) / p.before) * 100
}
