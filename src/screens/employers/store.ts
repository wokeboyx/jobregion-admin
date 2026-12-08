import { useSyncExternalStore } from "react"

import { ANCHOR_DATE, currentAdminId } from "@/lib/mock-data"
import {
  INVITE_DAYS,
  employerPages,
  type ClaimRequest,
  type EmployerJob,
  type EmployerPage,
  type HandoffInvite,
  type PageRole,
} from "@/lib/employers-data"
import { addAuditRow } from "@/screens/audit-log/generated"

/**
 * Employer pages are changed on the list, the create page, each page's detail and the post-job flow, so the session's
 * changes live here (like the categories store). Every change is stamped on the page's activity and the audit log.
 */
let pages: EmployerPage[] = employerPages
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function setPages(update: (current: EmployerPage[]) => EmployerPage[]) {
  pages = update(pages)
  listeners.forEach((l) => l())
}

export function useEmployers() {
  return useSyncExternalStore(subscribe, () => pages)
}

export function getEmployers() {
  return pages
}

export function getEmployer(id?: string) {
  return pages.find((p) => p.id === id)
}

export const isHandleTaken = (handle: string, exceptId?: string) => pages.some((p) => p.handle === handle && p.id !== exceptId)

const pad = (n: number) => String(n).padStart(2, "0")

/** The demo's "today" with the real clock time, so new entries sort to the top. */
function now() {
  const d = new Date()
  return `${ANCHOR_DATE} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function addDays(n: number) {
  const d = new Date(`${ANCHOR_DATE}T00:00:00`)
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

let seq = 0
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${++seq}`

/** Applies a change to one page, bumps its updated date and records what happened. */
function change(id: string, text: string, update: (p: EmployerPage) => Partial<EmployerPage>) {
  const page = getEmployer(id)
  if (!page) return
  const at = now()
  setPages((ps) =>
    ps.map((p) =>
      p.id === id
        ? { ...p, ...update(p), updatedAt: ANCHOR_DATE, activity: [{ id: uid("act"), at, adminId: currentAdminId, text }, ...p.activity] }
        : p,
    ),
  )
  addAuditRow({ adminId: currentAdminId, action: text, category: "employers", target: { label: page.name, to: `/employers/${id}` }, timestamp: at })
}

const setInvite = (p: EmployerPage, inviteId: string, patch: Partial<HandoffInvite>) => ({
  invites: p.invites.map((i) => (i.id === inviteId ? { ...i, ...patch } : i)),
})

const setClaim = (p: EmployerPage, claimId: string, patch: Partial<ClaimRequest>) => ({
  claims: p.claims.map((c) => (c.id === claimId ? { ...c, ...patch } : c)),
})

function newInvite(input: { name: string; email: string; role: PageRole }): HandoffInvite {
  return {
    id: uid("inv"),
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    role: input.role,
    sentAt: ANCHOR_DATE,
    expiresAt: addDays(INVITE_DAYS),
    status: "sent",
    sentById: currentAdminId,
  }
}

export type NewEmployer = Pick<EmployerPage, "name" | "handle" | "logo" | "industry" | "size" | "headquarters" | "website" | "careersUrl" | "about">

export const employerActions = {
  create(input: NewEmployer) {
    const base = input.handle
    const id = isHandleTaken(base) || getEmployer(base) ? `${base}-${Date.now().toString(36)}` : base
    const at = now()
    const page: EmployerPage = {
      ...input,
      id,
      management: "managed",
      verified: true,
      followers: 0,
      reviews: 0,
      createdAt: ANCHOR_DATE,
      updatedAt: ANCHOR_DATE,
      createdById: currentAdminId,
      managerIds: [currentAdminId],
      jobs: [],
      admins: [],
      invites: [],
      claims: [],
      activity: [{ id: uid("act"), at, adminId: currentAdminId, text: "Created the hiring profile as Managed by Jobs Region" }],
    }
    setPages((ps) => [page, ...ps])
    addAuditRow({ adminId: currentAdminId, action: "Created hiring profile", category: "employers", target: { label: page.name, to: `/employers/${id}` }, timestamp: at })
    return id
  },

  update(id: string, patch: Partial<EmployerPage>, what: string) {
    change(id, `Edited ${what}`, () => patch)
  },

  addJob(id: string, job: Omit<EmployerJob, "id">) {
    change(id, `Posted "${job.title}"`, (p) => ({ jobs: [{ ...job, id: uid("job") }, ...p.jobs] }))
  },

  sendInvite(id: string, input: { name: string; email: string; role: PageRole }) {
    const invite = newInvite(input)
    change(id, `Invited ${invite.name} (${invite.email}) as ${invite.role} to take over the hiring profile`, (p) => ({ invites: [invite, ...p.invites] }))
  },

  resendInvite(id: string, invite: HandoffInvite) {
    change(id, `Resent the invite to ${invite.email}`, (p) => setInvite(p, invite.id, { resentAt: ANCHOR_DATE, expiresAt: addDays(INVITE_DAYS) }))
  },

  cancelInvite(id: string, invite: HandoffInvite) {
    change(id, `Cancelled the invite to ${invite.email}`, (p) => setInvite(p, invite.id, { status: "cancelled" }))
  },

  /** Demo only: what happens when the person accepts the email invite and signs in. */
  acceptInvite(id: string, invite: HandoffInvite) {
    change(id, `${invite.name} accepted the invite. The page is now run by the employer`, (p) => ({
      // Other open invites for the page go too: the new Owner adds the rest of their team.
      invites: p.invites.map((i) =>
        i.id === invite.id ? { ...i, status: "accepted" as const } : i.status === "sent" ? { ...i, status: "cancelled" as const } : i,
      ),
      management: "employer",
      handedOffAt: ANCHOR_DATE,
      // The first person in always owns the page, so there's someone who can add the rest of the team.
      admins: [{ id: uid("pa"), name: invite.name, email: invite.email, role: p.admins.length ? invite.role : "Owner", since: ANCHOR_DATE }, ...p.admins],
    }))
  },

  approveClaim(id: string, claim: ClaimRequest) {
    const invite = newInvite({ name: claim.name, email: claim.email, role: "Owner" })
    change(id, `Approved the claim from ${claim.name} and invited them as Owner`, (p) => ({
      ...setClaim(p, claim.id, { status: "approved" }),
      invites: [invite, ...p.invites],
    }))
  },

  declineClaim(id: string, claim: ClaimRequest) {
    change(id, `Declined the claim from ${claim.name} (${claim.email})`, (p) => setClaim(p, claim.id, { status: "declined" }))
  },

  takeBack(id: string, reason: string) {
    change(id, `Took back management${reason ? `: ${reason}` : ""}`, (p) => ({
      management: "managed",
      handedOffAt: undefined,
      managerIds: p.managerIds.includes(currentAdminId) ? p.managerIds : [currentAdminId, ...p.managerIds],
      admins: [],
    }))
  },
}
