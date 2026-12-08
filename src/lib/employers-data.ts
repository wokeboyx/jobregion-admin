/**
 * Employer pages: the company profiles people see on the app and at jobsregion.com/<handle>.
 *
 * Most are run by the business itself (someone signed up and chose "Business" as their hiring side). Some are made by
 * the Jobs Region team for employers who aren't on Jobs Region yet, like MTN: we post their jobs from their careers
 * page and the page shows "Managed by Jobs Region". When the employer wants it, we hand the page off: their staff
 * become its admins, and jobs, followers and reviews stay.
 */

export type Management = "managed" | "employer"
export type PageRole = "Owner" | "Admin" | "Recruiter"

export const PAGE_ROLES: { value: PageRole; label: string; hint: string }[] = [
  { value: "Owner", label: "Owner", hint: "Full control, including other admins" },
  { value: "Admin", label: "Admin", hint: "Edits the profile and posts jobs" },
  { value: "Recruiter", label: "Recruiter", hint: "Posts jobs and talks to applicants" },
]

export const INDUSTRIES = [
  "Telecommunications",
  "Banking and finance",
  "Fintech",
  "Health care",
  "Manufacturing",
  "Oil and gas",
  "Retail",
  "Logistics",
  "Events and hospitality",
  "Facilities and cleaning",
  "Technology",
  "Education",
  "Other",
]

export const COMPANY_SIZES = ["1–10 people", "11–50 people", "51–200 people", "201–1,000 people", "1,000+ people"]

export type EmployerLogo = { kind: "tile"; bg: string; fg: string; text: string } | { kind: "image"; src: string }

export interface EmployerJob {
  id: string
  title: string
  location: string
  employment: string
  posted: string
  applicants: number
  status: "Open" | "Closed"
  /** Set for jobs posted through the admin flow, so the row opens the job. */
  jobId?: string
}

export interface PageAdmin {
  id: string
  name: string
  email: string
  role: PageRole
  since: string
}

export type InviteStatus = "sent" | "accepted" | "cancelled"

export interface HandoffInvite {
  id: string
  name: string
  email: string
  role: PageRole
  sentAt: string
  expiresAt: string
  status: InviteStatus
  sentById: string
  resentAt?: string
}

export interface ClaimRequest {
  id: string
  name: string
  email: string
  jobTitle: string
  date: string
  from: "App" | "Website"
  message?: string
  status: "pending" | "approved" | "declined"
}

export interface EmployerActivity {
  id: string
  /** "2026-07-07 09:12" */
  at: string
  adminId?: string
  text: string
}

export interface EmployerPage {
  id: string
  name: string
  handle: string
  logo?: EmployerLogo
  industry: string
  size: string
  headquarters: string
  website: string
  careersUrl?: string
  about: string
  management: Management
  verified: boolean
  followers: number
  reviews: number
  rating?: number
  createdAt: string
  updatedAt: string
  /** Admin who created a managed page. */
  createdById?: string
  /** Jobs Region admins who look after a managed page. */
  managerIds: string[]
  handedOffAt?: string
  jobs: EmployerJob[]
  /** The employer's own staff. Empty while Jobs Region runs the page. */
  admins: PageAdmin[]
  invites: HandoffInvite[]
  claims: ClaimRequest[]
  activity: EmployerActivity[]
}

/** Handles that can't be taken because they're pages on jobsregion.com. */
export const RESERVED_HANDLES = ["jobs", "employers", "companies", "about", "help", "blog", "login", "signup", "admin", "settings", "people", "app"]

export const INVITE_DAYS = 14

export const employerPages: EmployerPage[] = [
  {
    id: "mtn",
    name: "MTN Nigeria",
    handle: "mtnng",
    logo: { kind: "tile", bg: "#FFCB05", fg: "#000000", text: "MTN" },
    industry: "Telecommunications",
    size: "1,000+ people",
    headquarters: "Ikoyi, Lagos",
    website: "https://www.mtn.ng",
    careersUrl: "https://www.mtn.ng/careers",
    about:
      "Nigeria's largest mobile network, with voice, data, fintech and digital services for more than 80 million customers. Jobs on this profile come from MTN's careers site.",
    management: "managed",
    verified: true,
    followers: 4213,
    reviews: 0,
    createdAt: "2026-05-12",
    updatedAt: "2026-07-04",
    createdById: "A-01",
    managerIds: ["A-01", "A-02"],
    jobs: [
      { id: "mtn-1", title: "Network engineer (RAN)", location: "Lagos", employment: "Full-time", posted: "2026-07-04", applicants: 186, status: "Open" },
      { id: "mtn-2", title: "Customer experience lead", location: "Abuja", employment: "Full-time", posted: "2026-06-26", applicants: 94, status: "Open" },
      { id: "mtn-3", title: "Graduate trainee (2027 intake)", location: "Lagos, Abuja, Port Harcourt", employment: "Full-time", posted: "2026-06-18", applicants: 1342, status: "Open" },
      { id: "mtn-4", title: "Retail sales executive", location: "Ibadan", employment: "Contract", posted: "2026-05-20", applicants: 211, status: "Closed" },
    ],
    admins: [],
    invites: [],
    claims: [
      {
        id: "claim-mtn-1",
        name: "Adaeze Okafor",
        email: "adaeze.okafor@mtn.ng",
        jobTitle: "Talent Acquisition Manager",
        date: "2026-07-06",
        from: "Website",
        message: "We'd like to manage our own page and post roles directly. I lead campus and experienced hiring.",
        status: "pending",
      },
    ],
    activity: [
      { id: "act-mtn-4", at: "2026-07-06 16:40", text: "Adaeze Okafor (adaeze.okafor@mtn.ng) asked to take over the profile from the website" },
      { id: "act-mtn-3", at: "2026-07-04 10:05", adminId: "A-02", text: "Posted \"Network engineer (RAN)\" from the careers page" },
      { id: "act-mtn-2", at: "2026-06-18 11:30", adminId: "A-02", text: "Posted \"Graduate trainee (2027 intake)\" from the careers page" },
      { id: "act-mtn-1", at: "2026-05-12 09:15", adminId: "A-01", text: "Created the hiring profile as Managed by Jobs Region" },
    ],
  },
  {
    id: "dangote-cement",
    name: "Dangote Cement",
    handle: "dangotecement",
    logo: { kind: "tile", bg: "#0B3B8C", fg: "#FFFFFF", text: "DC" },
    industry: "Manufacturing",
    size: "1,000+ people",
    headquarters: "Falomo, Lagos",
    website: "https://www.dangotecement.com",
    careersUrl: "https://www.dangotecement.com/careers",
    about: "Africa's largest cement producer, with plants in ten countries. Jobs on this profile come from Dangote Cement's careers site.",
    management: "managed",
    verified: true,
    followers: 1870,
    reviews: 0,
    createdAt: "2026-06-02",
    updatedAt: "2026-07-03",
    createdById: "A-01",
    managerIds: ["A-01"],
    jobs: [
      { id: "dc-1", title: "Plant maintenance engineer", location: "Obajana, Kogi", employment: "Full-time", posted: "2026-06-30", applicants: 77, status: "Open" },
      { id: "dc-2", title: "HSE officer", location: "Ibese, Ogun", employment: "Full-time", posted: "2026-06-12", applicants: 58, status: "Open" },
    ],
    admins: [],
    invites: [
      {
        id: "inv-dc-1",
        name: "Ibrahim Musa",
        email: "ibrahim.musa@dangotecement.com",
        role: "Owner",
        sentAt: "2026-07-03",
        expiresAt: "2026-07-17",
        status: "sent",
        sentById: "A-01",
      },
    ],
    claims: [],
    activity: [
      { id: "act-dc-3", at: "2026-07-03 14:20", adminId: "A-01", text: "Invited Ibrahim Musa (ibrahim.musa@dangotecement.com) as Owner" },
      { id: "act-dc-2", at: "2026-06-30 09:10", adminId: "A-01", text: "Posted \"Plant maintenance engineer\" from the careers page" },
      { id: "act-dc-1", at: "2026-06-02 12:00", adminId: "A-01", text: "Created the hiring profile as Managed by Jobs Region" },
    ],
  },
  {
    id: "brightpath",
    name: "Brightpath Fintech",
    handle: "brightpath",
    logo: { kind: "tile", bg: "#4F46E5", fg: "#FFFFFF", text: "B" },
    industry: "Fintech",
    size: "51–200 people",
    headquarters: "Yaba, Lagos",
    website: "https://brightpath.example.com",
    about: "Payments and savings tools for small businesses across Nigeria.",
    management: "employer",
    verified: true,
    followers: 2140,
    reviews: 18,
    rating: 4.6,
    createdAt: "2025-11-03",
    updatedAt: "2026-07-05",
    managerIds: [],
    jobs: [
      { id: "bp-1", title: "Senior backend engineer", location: "Lagos (hybrid)", employment: "Full-time", posted: "2026-07-01", applicants: 64, status: "Open" },
      { id: "bp-2", title: "Product designer", location: "Remote", employment: "Full-time", posted: "2026-06-22", applicants: 101, status: "Open" },
      { id: "bp-3", title: "Customer support associate", location: "Lagos", employment: "Full-time", posted: "2026-06-10", applicants: 230, status: "Open" },
    ],
    admins: [
      { id: "pa-bp-1", name: "Tobi Adeyemi", email: "tobi@brightpath.example.com", role: "Owner", since: "2025-11-03" },
      { id: "pa-bp-2", name: "Ngozi Eze", email: "ngozi@brightpath.example.com", role: "Recruiter", since: "2026-02-14" },
    ],
    invites: [],
    claims: [],
    activity: [{ id: "act-bp-1", at: "2025-11-03 10:00", text: "Tobi Adeyemi created the hiring profile from the app" }],
  },
  {
    id: "kora-health",
    name: "Kora Health",
    handle: "korahealth",
    logo: { kind: "tile", bg: "#0F766E", fg: "#FFFFFF", text: "K" },
    industry: "Health care",
    size: "11–50 people",
    headquarters: "Wuse 2, Abuja",
    website: "https://korahealth.example.com",
    about: "Clinics and home care for families in Abuja.",
    management: "employer",
    verified: true,
    followers: 860,
    reviews: 9,
    rating: 4.8,
    createdAt: "2026-01-19",
    updatedAt: "2026-06-29",
    managerIds: [],
    jobs: [
      { id: "kh-1", title: "Registered nurse (night shift)", location: "Abuja", employment: "Full-time", posted: "2026-06-29", applicants: 41, status: "Open" },
      { id: "kh-2", title: "Home care assistant", location: "Abuja", employment: "Part-time", posted: "2026-06-15", applicants: 38, status: "Open" },
    ],
    admins: [{ id: "pa-kh-1", name: "Dr. Fatima Sani", email: "fatima@korahealth.example.com", role: "Owner", since: "2026-01-19" }],
    invites: [],
    claims: [],
    activity: [{ id: "act-kh-1", at: "2026-01-19 08:45", text: "Dr. Fatima Sani created the hiring profile from the app" }],
  },
  {
    id: "emv-services",
    name: "EMV Services",
    handle: "emvservices",
    logo: { kind: "tile", bg: "#1F2937", fg: "#FFFFFF", text: "EMV" },
    industry: "Facilities and cleaning",
    size: "51–200 people",
    headquarters: "Lekki, Lagos",
    website: "https://emvservices.example.com",
    about: "Cleaning, security and facility staff for offices and estates in Lagos.",
    management: "employer",
    verified: true,
    followers: 512,
    reviews: 27,
    rating: 4.3,
    createdAt: "2025-09-08",
    updatedAt: "2026-07-02",
    managerIds: [],
    jobs: [
      { id: "emv-1", title: "Office cleaner (Victoria Island)", location: "Lagos", employment: "Full-time", posted: "2026-07-02", applicants: 88, status: "Open" },
      { id: "emv-2", title: "Estate security guard", location: "Lekki, Lagos", employment: "Full-time", posted: "2026-06-24", applicants: 53, status: "Open" },
      { id: "emv-3", title: "Facility supervisor", location: "Lagos", employment: "Full-time", posted: "2026-06-05", applicants: 19, status: "Open" },
      { id: "emv-4", title: "Cleaner (weekends)", location: "Ikeja, Lagos", employment: "Part-time", posted: "2026-04-11", applicants: 64, status: "Closed" },
    ],
    admins: [{ id: "pa-emv-1", name: "Emeka Vincent", email: "emeka@emvservices.example.com", role: "Owner", since: "2025-09-08" }],
    invites: [],
    claims: [],
    activity: [{ id: "act-emv-1", at: "2025-09-08 13:30", text: "Emeka Vincent created the hiring profile from the app" }],
  },
  {
    id: "lagos-events",
    name: "Lagos Events Co.",
    handle: "lagosevents",
    logo: { kind: "tile", bg: "#BE185D", fg: "#FFFFFF", text: "LE" },
    industry: "Events and hospitality",
    size: "11–50 people",
    headquarters: "Surulere, Lagos",
    website: "https://lagosevents.example.com",
    about: "Weddings, launches and corporate events, with ushers, servers and set-up crews on call.",
    management: "employer",
    verified: false,
    followers: 1290,
    reviews: 34,
    rating: 4.5,
    createdAt: "2025-12-01",
    updatedAt: "2026-06-30",
    managerIds: [],
    jobs: [
      { id: "le-1", title: "Event ushers (Saturday)", location: "Lagos", employment: "Contract", posted: "2026-06-30", applicants: 120, status: "Open" },
    ],
    admins: [{ id: "pa-le-1", name: "Bisi Lawal", email: "bisi@lagosevents.example.com", role: "Owner", since: "2025-12-01" }],
    invites: [],
    claims: [],
    activity: [{ id: "act-le-1", at: "2025-12-01 17:20", text: "Bisi Lawal created the hiring profile from the app" }],
  },
]

/* ---------- helpers ---------- */

export const openJobCount = (e: EmployerPage) => e.jobs.filter((j) => j.status === "Open").length
export const pendingInvites = (e: EmployerPage) => e.invites.filter((i) => i.status === "sent")
export const pendingClaims = (e: EmployerPage) => e.claims.filter((c) => c.status === "pending")
export const isHandoffPending = (e: EmployerPage) => e.management === "managed" && pendingInvites(e).length > 0

/** "https://www.mtn.ng/about" → "mtn.ng" */
export function domainOf(url: string) {
  try {
    return new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname.replace(/^www\./, "").toLowerCase()
  } catch {
    return ""
  }
}

/** A work email matches when its domain is the website's domain or a subdomain of it. */
export function emailMatchesWebsite(email: string, website: string) {
  const site = domainOf(website)
  const at = email.trim().toLowerCase().split("@")[1]
  if (!site || !at) return true
  return at === site || at.endsWith(`.${site}`)
}

/** "MTN Nigeria" → "mtnnigeria" */
export function handleFrom(name: string) {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 30)
}

export function handleError(handle: string, takenBy: (h: string) => boolean) {
  if (!handle) return "Add a handle"
  if (!/^[a-z0-9]+$/.test(handle)) return "Use lowercase letters and numbers only"
  if (handle.length < 3) return "Use at least 3 characters"
  if (RESERVED_HANDLES.includes(handle)) return "That handle is reserved for a Jobs Region page"
  if (takenBy(handle)) return `jobsregion.com/${handle} is taken`
  return undefined
}

export const longDate = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
