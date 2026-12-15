/*
 * The career journey, qualifications and portfolio link on a professional work profile, as the web app collects them.
 * Service profiles don't have these. Hand-written data wins; any other professional profile gets a stable made-up CV
 * from its id (a hash, not the seeded generator, so adding this didn't change any other generated user).
 */
import { ANCHOR_DATE, type CareerEntry, type Qualification } from "@/lib/mock-data"
import { hashOf } from "./profiles"

export interface ProfessionalCv {
  career: CareerEntry[]
  qualifications: Qualification[]
  portfolioUrl?: string
}

const THIS_YEAR = Number(ANCHOR_DATE.slice(0, 4))

/** Role ladders by field, most senior last. The profile's own title becomes the current role. */
const LADDERS: { match: RegExp; roles: string[]; skills: string[][] }[] = [
  {
    match: /tech|web|frontend|developer|software|website|phone repair/i,
    roles: ["Junior web developer", "Frontend developer", "Senior frontend developer"],
    skills: [["HTML", "CSS", "JavaScript"], ["React", "TypeScript", "REST APIs"], ["React", "Next.js", "Design systems"]],
  },
  {
    match: /data|analyst/i,
    roles: ["Data entry officer", "Junior data analyst", "Data analyst"],
    skills: [["Excel", "Data cleaning"], ["SQL", "Excel", "Reporting"], ["SQL", "Power BI", "Python"]],
  },
  {
    match: /customer|support|service agent/i,
    roles: ["Call centre agent", "Customer service agent", "Customer service team lead"],
    skills: [["Calls", "CRM"], ["Email support", "Complaints handling"], ["Team leadership", "Quality checks"]],
  },
  {
    match: /construct|site|supervisor|engineer/i,
    roles: ["Site assistant", "Assistant site engineer", "Site supervisor"],
    skills: [["Site safety", "Materials"], ["Setting out", "Bill of quantities"], ["Team lead", "Site safety", "Reporting"]],
  },
]
const FALLBACK = { roles: ["Assistant", "Officer", "Senior officer"], skills: [["Teamwork"], ["Reporting"], ["Team leadership"]] }

const COMPANIES = ["Paystack", "Flutterwave", "Interswitch", "Moniepoint", "Andela", "Jumia", "Kuda", "Hotels.ng", "MTN Nigeria", "Dangote Group"]
const DEGREES: [string, string][] = [
  ["BSc Computer Science", "University of Lagos"],
  ["BSc Economics", "Obafemi Awolowo University"],
  ["BEng Civil Engineering", "University of Nigeria, Nsukka"],
  ["HND Business Administration", "Yaba College of Technology"],
  ["BSc Mass Communication", "University of Ibadan"],
]
const CERTS: [string, string][] = [
  ["Google Data Analytics Certificate", "Google (Coursera)"],
  ["Meta Front-End Developer Professional Certificate", "Meta (Coursera)"],
  ["AWS Certified Cloud Practitioner", "Amazon Web Services"],
  ["HSE Level 2", "Institute of Safety Professionals of Nigeria"],
  ["Customer Service Professional", "Chartered Institute of Customer Relationship Management"],
]

/** Hand-written CVs for the demo's extra professional profiles. */
const KNOWN: Record<string, ProfessionalCv> = {
  "U-12-work-2": {
    career: [
      { role: "Senior Frontend Developer", company: "Novattra", from: 2022, skills: ["React", "Next.js", "TypeScript", "Design systems"] },
      { role: "Frontend Developer", company: "Paystack", from: 2019, to: 2022, skills: ["React", "Redux", "Storybook", "Accessibility"] },
      { role: "Junior Web Developer", company: "Hotels.ng", from: 2017, to: 2019, skills: ["JavaScript", "CSS", "jQuery"] },
    ],
    qualifications: [
      { kind: "academic", title: "BSc Computer Science", institution: "University of Lagos", year: 2016 },
      {
        kind: "certification",
        title: "Meta Front-End Developer Professional Certificate",
        institution: "Meta (Coursera)",
        year: 2023,
        url: "https://www.coursera.org/professional-certificates/meta-front-end-developer",
      },
      { kind: "certification", title: "AWS Certified Cloud Practitioner", institution: "Amazon Web Services", year: 2024 },
    ],
    portfolioUrl: "https://tolubankole.example.com",
  },
  "U-08-work-2": {
    career: [
      { role: "Assistant site engineer", company: "Julius Berger", from: 2023, skills: ["Setting out", "Bill of quantities", "Site safety"] },
      { role: "Site assistant", company: "Cappa & D'Alberto", from: 2021, to: 2023, skills: ["Materials", "Site safety"] },
    ],
    qualifications: [
      { kind: "academic", title: "HND Building Technology", institution: "Federal Polytechnic, Oko", year: 2020 },
      { kind: "certification", title: "HSE Level 2", institution: "Institute of Safety Professionals of Nigeria", year: 2022 },
    ],
  },
}

/** A stable CV for a professional profile: the profile's title as the current role, one or two roles before it. */
function derived(profileId: string, title: string, personName: string): ProfessionalCv {
  const h = hashOf(`${profileId}-cv`)
  const ladder = LADDERS.find((l) => l.match.test(title)) ?? FALLBACK
  const steps = 2 + (h % 2)
  const top = ladder.roles.length - 1
  const career: CareerEntry[] = []
  let to: number | undefined
  let year = THIS_YEAR - (1 + (h % 3))
  for (let i = 0; i < steps; i++) {
    const level = Math.max(0, top - i)
    career.push({
      role: i === 0 ? title : ladder.roles[level],
      company: COMPANIES[(h >>> (i * 4)) % COMPANIES.length],
      from: year,
      to,
      skills: ladder.skills[level],
    })
    to = year
    year -= 2 + ((h >>> (i * 3)) % 3)
  }
  const [degree, school] = DEGREES[(h >>> 5) % DEGREES.length]
  const qualifications: Qualification[] = [{ kind: "academic", title: degree, institution: school, year: year - 1 }]
  if (h % 3 !== 0) {
    const [cert, by] = CERTS[(h >>> 9) % CERTS.length]
    qualifications.unshift({ kind: "certification", title: cert, institution: by, year: THIS_YEAR - (h % 3) })
  }
  const slug = personName.toLowerCase().replace(/[^a-z]+/g, "")
  return { career, qualifications, portfolioUrl: h % 2 === 0 ? `https://${slug}.example.com` : undefined }
}

/** Hand-written data first, then what's stored on the seeker profile, then a derived CV. */
export function cvOf(
  profileId: string,
  title: string,
  personName: string,
  stored?: Partial<ProfessionalCv>,
): ProfessionalCv {
  const known = KNOWN[profileId]
  if (known) return known
  if (stored?.career?.length) return { career: stored.career, qualifications: stored.qualifications ?? [], portfolioUrl: stored.portfolioUrl }
  return derived(profileId, title, personName)
}

/** "2022 – Present · 4 yrs" for one role. */
export function roleDates(e: CareerEntry) {
  const end = e.to ?? THIS_YEAR
  const years = Math.max(1, end - e.from)
  return `${e.from} – ${e.to ?? "Present"} · ${years} yr${years === 1 ? "" : "s"}`
}
