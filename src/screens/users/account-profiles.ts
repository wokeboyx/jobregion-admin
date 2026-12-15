/*
 * Every profile on one account, as in the web app: one login can hold several work profiles (a tailor on weekends and
 * a frontend developer on weekdays) and several hiring profiles (hiring for home and hiring for a company). Each profile
 * has its own saved jobs or posts, chats, reviews and availability. Work profiles also have their own Pro; hiring
 * profiles never do (employers don't subscribe, they promote jobs).
 *
 * The first profile on each side comes from `seekerOf` / `employerOf` (what the rest of the user page shows). Extra
 * profiles for a few demo accounts are listed in EXTRA below; generated users get an extra one now and then so the
 * users list shows the "3 profiles" hint at scale.
 */
import { ANCHOR_DATE, type UserAccount } from "@/lib/mock-data"
import { employerOf, hashOf, hiresAs, postedJobsOf, reviewsAbout, seekerOf } from "./profiles"
import { cvOf, type ProfessionalCv } from "./career"

export type ProInterval = "Monthly" | "Yearly"

export interface ProState {
  active: boolean
  interval?: ProInterval
  /** When Pro ends or renews. */
  until?: string
}

interface ProfileBase {
  id: string
  name: string
  /** The first profile made on this side. The user page's tabs show this one. */
  main: boolean
  createdAt: string
  reviews: number
  rating: number | null
  hires: number
  chats: number
  summary?: string
}

export interface WorkProfile extends ProfileBase {
  side: "work"
  /** Pro is for job seekers only, so only work profiles have it. */
  pro: ProState
  type: "service" | "professional"
  categories: string[]
  skills: string[]
  availableForHire: boolean
  applied: number
  saved: number
  alerts: number
  yearsExperience?: string
  /** Professional profiles only: career journey, qualifications and portfolio link, as on the web app profile. */
  cv?: ProfessionalCv
}

export interface HiringProfile extends ProfileBase {
  side: "hire"
  type: "personal" | "business"
  company?: string
  hiresFor: string[]
  posts: number
  openPosts: number
  /** Posts opened to everyone (anyone can express interest), the rest go to recommended job seekers only. */
  openToEveryone: number
}

export type AccountProfile = WorkProfile | HiringProfile

type ExtraWork = Omit<WorkProfile, "side" | "main" | "cv">
type ExtraHire = Omit<HiringProfile, "side" | "main">

/** Extra profiles on the demo accounts, beyond the first one on each side. */
const EXTRA: Record<string, { work?: ExtraWork[]; hire?: ExtraHire[] }> = {
  "U-01": {
    work: [
      {
        id: "U-01-work-2",
        name: "Ngozi Stitches",
        type: "service",
        categories: ["Tailoring"],
        skills: ["Native wear", "Alterations", "School uniforms"],
        summary: "Evening and weekend tailoring in Yaba: native wear, alterations and school uniforms.",
        availableForHire: true,
        applied: 4,
        saved: 9,
        alerts: 1,
        pro: { active: false },
        reviews: 3,
        rating: 4.7,
        hires: 2,
        chats: 6,
        createdAt: "2026-09-14",
      },
    ],
  },
  "U-08": {
    work: [
      {
        id: "U-08-work-2",
        name: "Site supervisor",
        type: "professional",
        categories: ["Construction"],
        skills: ["Site safety", "Team lead", "Bill of quantities"],
        yearsExperience: "3–5 years",
        summary: "Looking for a full-time site supervisor role in Anambra or Enugu.",
        availableForHire: false,
        applied: 7,
        saved: 12,
        alerts: 2,
        pro: { active: true, interval: "Monthly", until: "2027-01-03" },
        reviews: 0,
        rating: null,
        hires: 0,
        chats: 3,
        createdAt: "2026-10-03",
      },
    ],
  },
  "U-12": {
    work: [
      {
        id: "U-12-work-2",
        name: "Senior Frontend Developer",
        type: "professional",
        categories: ["Tech & IT"],
        skills: ["React", "TypeScript", "Next.js", "Design systems"],
        yearsExperience: "6–9 years",
        summary: "Weekday remote frontend work. Open to contract or full-time roles.",
        availableForHire: true,
        applied: 11,
        saved: 18,
        alerts: 3,
        pro: { active: true, interval: "Yearly", until: "2027-08-21" },
        reviews: 2,
        rating: 5,
        hires: 1,
        chats: 9,
        createdAt: "2026-08-21",
      },
      {
        id: "U-12-work-3",
        name: "Tolu Tailoring",
        type: "service",
        categories: ["Tailoring"],
        skills: ["Agbada", "Kaftans", "Alterations"],
        summary: "Made-to-measure agbada and kaftans in Surulere.",
        availableForHire: false,
        applied: 1,
        saved: 3,
        alerts: 0,
        pro: { active: false },
        reviews: 0,
        rating: null,
        hires: 0,
        chats: 1,
        createdAt: "2026-11-02",
      },
    ],
    hire: [
      {
        id: "U-12-hire-2",
        name: "Personal hiring",
        type: "personal",
        hiresFor: ["Cleaner", "Plumber", "Nanny"],
        summary: "Hires for the family home in Ikeja.",
        posts: 3,
        openPosts: 1,
        openToEveryone: 2,
        reviews: 2,
        rating: 4.5,
        hires: 2,
        chats: 7,
        createdAt: "2026-09-30",
      },
    ],
  },
  "U-13": {
    hire: [
      {
        id: "U-13-hire-2",
        name: "CleanPro Facility Staffing",
        type: "business",
        company: "CleanPro Facility Staffing Ltd",
        hiresFor: ["Facility manager", "Security guard", "Office cleaner"],
        summary: "Staffing arm that places cleaners and guards in Lagos offices.",
        posts: 8,
        openPosts: 3,
        openToEveryone: 5,
        reviews: 4,
        rating: 4.6,
        hires: 9,
        chats: 31,
        createdAt: "2026-06-11",
      },
      {
        id: "U-13-hire-3",
        name: "Personal hiring",
        type: "personal",
        hiresFor: ["Driver", "Cook"],
        posts: 1,
        openPosts: 0,
        openToEveryone: 1,
        reviews: 1,
        rating: 5,
        hires: 1,
        chats: 2,
        createdAt: "2026-10-19",
      },
    ],
  },
  "U-14": {
    hire: [
      {
        id: "U-14-hire-2",
        name: "Ade Shortlets",
        type: "business",
        company: "Ade Shortlets Ltd",
        hiresFor: ["Housekeeper", "Electrician", "Laundry attendant"],
        summary: "Two shortlet flats in Ikeja GRA. Hires housekeepers between guests.",
        posts: 4,
        openPosts: 2,
        openToEveryone: 1,
        reviews: 1,
        rating: 4,
        hires: 3,
        chats: 11,
        createdAt: "2026-08-05",
      },
    ],
  },
}

const ratingOf = (rs: { rating: number; state: string }[]) => {
  const published = rs.filter((r) => r.state === "Published")
  return published.length ? published.reduce((s, r) => s + r.rating, 0) / published.length : null
}

const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

const GEN_TRADES: { name: string; type: WorkProfile["type"]; categories: string[]; skills: string[] }[] = [
  { name: "Weekend tailoring", type: "service", categories: ["Tailoring"], skills: ["Native wear", "Alterations"] },
  { name: "Customer service agent", type: "professional", categories: ["Customer service"], skills: ["Calls", "Email support"] },
  { name: "Small chops and catering", type: "service", categories: ["Catering"], skills: ["Small chops", "Event food"] },
  { name: "Data analyst", type: "professional", categories: ["Tech & IT"], skills: ["Excel", "SQL", "Power BI"] },
]

export function workProfilesOf(user: UserAccount): WorkProfile[] {
  const seeker = seekerOf(user)
  const list: WorkProfile[] = []
  if (seeker) {
    const rs = reviewsAbout(user.id, "seeker")
    const h = hashOf(`${user.id}-work`)
    const proActive = !!seeker.pro && seeker.pro.until >= ANCHOR_DATE
    list.push({
      id: `${user.id}-work-main`,
      side: "work",
      main: true,
      name: seeker.headline,
      type: seeker.workType === "corporate" ? "professional" : "service",
      categories: seeker.workAreas.map((a) => a.category),
      skills: [...new Set([...seeker.workAreas.flatMap((a) => a.subSkills), ...(user.skills ?? [])])].slice(0, 6),
      yearsExperience: seeker.yearsExperience,
      cv: seeker.workType === "corporate" ? cvOf(`${user.id}-work-main`, seeker.headline, user.name, seeker) : undefined,
      availableForHire: h % 5 !== 0,
      applied: 2 + (h % 14),
      saved: 3 + (h % 21),
      alerts: seeker.jobAlerts,
      pro: seeker.pro ? { active: proActive, interval: h % 3 === 0 ? "Yearly" : "Monthly", until: seeker.pro.until } : { active: false },
      reviews: rs.length,
      rating: ratingOf(rs),
      hires: hiresAs(user.id, "seeker").length,
      chats: 1 + (h % 17),
      createdAt: user.dateJoined,
    })
  }
  const extra = EXTRA[user.id]?.work
  if (extra)
    list.push(
      ...extra.map((p) => ({ ...p, side: "work" as const, main: false, cv: p.type === "professional" ? cvOf(p.id, p.name, user.name) : undefined })),
    )
  else if (seeker && user.id.startsWith("U-G") && hashOf(`${user.id}-extra`) % 6 === 0) {
    const h = hashOf(`${user.id}-extra`)
    const t = GEN_TRADES[h % GEN_TRADES.length]
    list.push({
      id: `${user.id}-work-2`,
      side: "work",
      main: false,
      ...t,
      cv: t.type === "professional" ? cvOf(`${user.id}-work-2`, t.name, user.name) : undefined,
      availableForHire: h % 2 === 0,
      applied: h % 6,
      saved: 1 + (h % 9),
      alerts: h % 3,
      pro: { active: false },
      reviews: 0,
      rating: null,
      hires: 0,
      chats: h % 4,
      createdAt: addDays(user.dateJoined, 20 + (h % 60)) > ANCHOR_DATE ? ANCHOR_DATE : addDays(user.dateJoined, 20 + (h % 60)),
    })
  }
  return list
}

export function hiringProfilesOf(user: UserAccount): HiringProfile[] {
  const employer = employerOf(user)
  const list: HiringProfile[] = []
  if (employer) {
    const rs = reviewsAbout(user.id, "employer")
    const posted = postedJobsOf(user.id)
    const h = hashOf(`${user.id}-hire`)
    const posts = Math.max(posted.length, user.accountUsage?.totalJobsPosted ?? user.jobsPosted?.length ?? 0)
    const business = employer.type === "business"
    list.push({
      id: `${user.id}-hire-main`,
      side: "hire",
      main: true,
      name: business ? (employer.company?.name ?? user.name) : "Personal hiring",
      type: business ? "business" : "personal",
      company: employer.company?.name,
      hiresFor: employer.interests,
      summary: employer.about,
      posts,
      openPosts: posted.filter((j) => j.statusLabel === "Open").length,
      openToEveryone: Math.round(posts * (0.4 + (h % 5) / 10)),
      reviews: rs.length,
      rating: ratingOf(rs),
      hires: hiresAs(user.id, "employer").length,
      chats: 2 + (h % 23),
      createdAt: user.dateJoined,
    })
  }
  const extra = EXTRA[user.id]?.hire
  if (extra) list.push(...extra.map((p) => ({ ...p, side: "hire" as const, main: false })))
  return list
}

export function profilesOfAccount(user: UserAccount): AccountProfile[] {
  return [...workProfilesOf(user), ...hiringProfilesOf(user)]
}

export function profileCountOf(user: UserAccount) {
  return workProfilesOf(user).length + hiringProfilesOf(user).length
}

export const WORK_TYPE_LABEL: Record<WorkProfile["type"], string> = { service: "Everyday work", professional: "Professional" }
export const HIRE_TYPE_LABEL: Record<HiringProfile["type"], string> = { personal: "Personal", business: "Business" }
