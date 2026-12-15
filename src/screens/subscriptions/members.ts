import { subscribers, users, type UserRole } from "@/lib/mock-data"
import { fakePerson } from "@/lib/payments-data"

/** A Pro member row: the hand-written subscribers (real users) plus generated ones to show the table at scale. */
export interface Member {
  id: string
  /** Set when the member is a known user, so the row can open their page. */
  userId?: string
  name: string
  email: string
  roles: UserRole[]
  planId: string
  /** How often they pay: every month, or once a year at the yearly discount. */
  interval: "Monthly" | "Yearly"
  active: boolean
  startDate: string
  /** Empty when cancelled. */
  nextBillingDate: string
}

function seeded(seed: number) {
  let s = seed % 2147483647
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

const ANCHOR = Date.UTC(2026, 6, 7)
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)

function generateMembers(count: number): Member[] {
  const rand = seeded(918273)
  return Array.from({ length: count }, (_, i): Member => {
    const person = fakePerson(rand)
    const daysAgo = Math.floor(rand() * 420)
    const start = ANCHOR - daysAgo * 86400000
    const legacy = daysAgo > 300 && rand() < 0.5
    const active = !legacy && rand() > 0.14
    const r = rand()
    // About a third pay yearly; the legacy plan was monthly only.
    const interval = !legacy && rand() < 0.34 ? "Yearly" : "Monthly"
    // Next billing: the next monthly (or yearly) anniversary of the start date after today.
    const startDate = new Date(start)
    const next =
      interval === "Yearly"
        ? new Date(Date.UTC(2026, startDate.getUTCMonth(), startDate.getUTCDate()))
        : new Date(Date.UTC(2026, 6, startDate.getUTCDate()))
    while (next.getTime() <= ANCHOR) {
      if (interval === "Yearly") next.setUTCFullYear(next.getUTCFullYear() + 1)
      else next.setUTCMonth(next.getUTCMonth() + 1)
    }
    return {
      id: `MEM-${String(i + 1).padStart(3, "0")}`,
      name: person.name,
      email: person.email,
      roles: r < 0.85 ? ["Worker"] : ["Worker", "Employer"],
      planId: legacy ? "PLAN-02" : "PLAN-01",
      interval,
      active,
      startDate: iso(start),
      nextBillingDate: active ? iso(next.getTime()) : "",
    }
  })
}

export const members: Member[] = [
  ...subscribers.flatMap((s): Member[] => {
    const user = users.find((u) => u.id === s.userId)
    // Pro is for job seekers only, so an employer-only account can't be a member.
    if (!user || !user.roles.includes("Worker")) return []
    const active = s.statusLabel === "Active"
    return [
      {
        id: s.id,
        userId: user.id,
        name: user.name,
        email: user.email,
        roles: user.roles,
        planId: s.planId,
        // Hand-written subscribers billed a year after they started are on the yearly plan.
        interval: s.nextBillingDate.startsWith("2027") ? "Yearly" : "Monthly",
        active,
        startDate: s.startDate,
        nextBillingDate: active ? s.nextBillingDate : "",
      },
    ]
  }),
  ...generateMembers(300),
]
