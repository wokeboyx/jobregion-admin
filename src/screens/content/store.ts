import { useSyncExternalStore } from "react"

import { ANCHOR_DATE, blogPosts } from "@/lib/mock-data"
import { coverFor, jobCover } from "@/lib/photos"

/*
 * Ready-to-share social posts made from what's on Jobs Region: new and featured jobs, hiring numbers, success stories,
 * tips, blog posts and announcements. The team copies the caption and link into each channel, then marks it shared.
 * Kept for the session like the other screens.
 */

export type Channel = "WhatsApp" | "Telegram" | "X" | "Instagram" | "LinkedIn" | "Facebook"
export const CHANNELS: Channel[] = ["WhatsApp", "Telegram", "X", "Instagram", "LinkedIn", "Facebook"]

export type PostType = "job" | "featured" | "stats" | "story" | "tip" | "blog" | "announcement"
export const TYPE_LABEL: Record<PostType, string> = {
  job: "New job",
  featured: "Featured job",
  stats: "Hiring stats",
  story: "Success story",
  tip: "Tip",
  blog: "Blog post",
  announcement: "Announcement",
}

export type PostStatus = "Draft" | "Scheduled" | "Shared"

export interface SocialPost {
  id: string
  type: PostType
  /** What it's about, for the team. Not part of the caption. */
  title: string
  caption: string
  link: string
  image?: string
  channels: Channel[]
  status: PostStatus
  /** Made on (draft), going out on (scheduled) or shared on. "2026-07-08" or "2026-07-08T09:00". */
  date: string
  /** Where it came from, e.g. "Job J-03". */
  source?: string
}

const SITE = "https://jobsregion.com"
const blog = (id: string) => blogPosts.find((p) => p.id === id)!

const SEED: SocialPost[] = [
  {
    id: "SP-01",
    type: "job",
    title: "Electrician needed in Ibadan",
    caption: "Electrician needed in Bodija, Ibadan. Rewiring a 3-bedroom flat this weekend. Budget ₦85,000.\n\nOpen to everyone: tap the link and press Express interest.",
    link: `${SITE}/jobs/J-03`,
    image: jobCover("J-03"),
    channels: ["WhatsApp", "Telegram", "Facebook"],
    status: "Draft",
    date: "2026-07-07",
    source: "Job J-03",
  },
  {
    id: "SP-02",
    type: "featured",
    title: "Event staff for Lekki wedding",
    caption: "Featured: 12 ushers and 2 photographers for a Lekki wedding on Saturday. Paid same day.\n\nSee the job and express interest on Jobs Region.",
    link: `${SITE}/jobs/J-08`,
    image: jobCover("J-08"),
    channels: ["Instagram", "WhatsApp", "X"],
    status: "Scheduled",
    date: "2026-07-09T09:00",
    source: "Job J-08",
  },
  {
    id: "SP-03",
    type: "stats",
    title: "June hiring numbers",
    caption: "In June, 1,940 people got hired on Jobs Region. Cleaning, driving and tech led the way, and most first hires happened in under 4 days.\n\nPost a job or find work today.",
    link: SITE,
    image: coverFor("stats-june"),
    channels: ["LinkedIn", "X", "Facebook"],
    status: "Shared",
    date: "2026-07-02",
  },
  {
    id: "SP-04",
    type: "story",
    title: "Ngozi got 3 regular clients",
    caption: "Ngozi from Lagos started on Jobs Region in June. Three families now book her every week for cleaning and childcare.\n\n\"I stopped waiting for referrals.\" Find work near you.",
    link: `${SITE}/stories/ngozi`,
    image: jobCover("J-01"),
    channels: ["Instagram", "Facebook", "WhatsApp"],
    status: "Draft",
    date: "2026-07-06",
  },
  {
    id: "SP-05",
    type: "tip",
    title: "Add photos of your work",
    caption: "Tip: profiles with 4 or more work photos get about twice as many messages. Add yours in Profile, then Work photos.",
    link: `${SITE}/help/work-photos`,
    channels: ["WhatsApp", "Telegram", "X"],
    status: "Scheduled",
    date: "2026-07-10T12:30",
  },
  {
    id: "SP-06",
    type: "blog",
    title: blog("BP-03").title,
    caption: "Not sure what to charge? Our quick guide to pricing a job fairly, for both sides.",
    link: `${SITE}/blog/pricing-a-job-fairly`,
    image: coverFor("BP-03"),
    channels: ["LinkedIn", "Facebook", "X"],
    status: "Shared",
    date: "2026-06-21",
    source: "Blog BP-03",
  },
  {
    id: "SP-07",
    type: "announcement",
    title: "Pro now has a yearly plan",
    caption: "Jobs Region Pro now comes monthly or yearly. Pay for a year and save 20%. No banner ads, alerts that fit you, and you get recommended to employers.",
    link: `${SITE}/pro`,
    image: coverFor("pro-yearly"),
    channels: ["WhatsApp", "Instagram", "X", "LinkedIn", "Facebook", "Telegram"],
    status: "Draft",
    date: "2026-07-07",
  },
  {
    id: "SP-08",
    type: "job",
    title: "Plumber for leaking kitchen pipe",
    caption: "Plumber wanted in Ikeja to fix a leaking kitchen pipe. Tomorrow morning.\n\nTap to see the job on Jobs Region.",
    link: `${SITE}/jobs/J-02`,
    image: jobCover("J-02"),
    channels: ["WhatsApp", "Telegram"],
    status: "Shared",
    date: "2026-07-05",
    source: "Job J-02",
  },
  {
    id: "SP-09",
    type: "featured",
    title: "Senior Frontend Developer, remote",
    caption: "Hiring: Senior Frontend Developer (React, TypeScript). Remote, Nigeria-based. Only recommended job seekers can apply for now.\n\nMake your profile and get recommended.",
    link: `${SITE}/jobs/J-G014`,
    image: coverFor("frontend"),
    channels: ["LinkedIn", "X"],
    status: "Scheduled",
    date: "2026-07-11T08:00",
    source: "Job J-G014",
  },
  {
    id: "SP-10",
    type: "blog",
    title: blog("BP-04").title,
    caption: "Want more people to hire you? Our full guide to a profile that stands out: photos, skills and reviews.",
    link: `${SITE}/blog/standout-worker-profile`,
    image: coverFor("BP-04"),
    channels: ["Facebook", "Instagram"],
    status: "Draft",
    date: "2026-07-04",
    source: "Blog BP-04",
  },
  {
    id: "SP-11",
    type: "tip",
    title: "Check before you pay",
    caption: "Safety tip: never pay a fee to apply for a job. If anyone asks, report it in the chat and we'll look into it.",
    link: `${SITE}/help/safety`,
    channels: ["WhatsApp", "X", "Facebook", "Telegram"],
    status: "Shared",
    date: "2026-06-28",
  },
  {
    id: "SP-12",
    type: "stats",
    title: "Lagos this week",
    caption: "Over 300 jobs posted in Lagos this week. Cleaning, plumbing and events are busiest. Find one near you.",
    link: `${SITE}/jobs?state=lagos`,
    channels: ["WhatsApp", "Telegram", "X"],
    status: "Draft",
    date: "2026-07-07",
  },
]

let posts = SEED
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function set(update: (current: SocialPost[]) => SocialPost[]) {
  posts = update(posts)
  listeners.forEach((l) => l())
}

export function useSocialPosts() {
  return useSyncExternalStore(subscribe, () => posts)
}

export const postActions = {
  add(input: Omit<SocialPost, "id" | "status" | "date">) {
    set((ps) => [{ ...input, id: `SP-${Date.now()}`, status: "Draft", date: ANCHOR_DATE }, ...ps])
  },
  update(id: string, patch: Partial<SocialPost>) {
    set((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)))
  },
  markShared(id: string) {
    set((ps) => ps.map((p) => (p.id === id ? { ...p, status: "Shared", date: ANCHOR_DATE } : p)))
  },
  schedule(id: string, when: string) {
    set((ps) => ps.map((p) => (p.id === id ? { ...p, status: "Scheduled", date: when } : p)))
  },
  remove(id: string) {
    set((ps) => ps.filter((p) => p.id !== id))
  },
}
