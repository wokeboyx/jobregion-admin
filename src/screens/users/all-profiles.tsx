import { useState } from "react"
import { Briefcase, Building2, Crown, UserRound } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogTextButton } from "@/components/ui/dialog"
import type { UserAccount } from "@/lib/mock-data"
import { cn } from "@/lib/utils"
import {
  HIRE_TYPE_LABEL,
  WORK_TYPE_LABEL,
  hiringProfilesOf,
  workProfilesOf,
  type AccountProfile,
  type HiringProfile,
  type WorkProfile,
} from "./account-profiles"
import { CvSubSections } from "./career-parts"
import { InfoRow, Pills, StatusDot, SubSection } from "./detail-parts"

const longDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })

/** Work profiles only: hiring profiles have no Pro. */
function proLabel(p: WorkProfile) {
  if (!p.pro.active) return "Free"
  return `Pro · ${p.pro.interval ?? "Monthly"}`
}

function ratingLabel(p: AccountProfile) {
  return p.rating ? `${p.rating.toFixed(1)} ★ (${p.reviews})` : `${p.reviews} review${p.reviews === 1 ? "" : "s"}`
}

function TypeTag({ children }: { children: string }) {
  return <span className="rounded-full border border-input px-2.5 py-0.5 text-caption font-medium text-foreground">{children}</span>
}

function Count({ value, label }: { value: string | number; label: string }) {
  return (
    <div>
      <p className="whitespace-nowrap text-body1 font-semibold tabular-nums text-foreground">{value}</p>
      <p className="whitespace-nowrap text-caption text-muted-foreground">{label}</p>
    </div>
  )
}

function ProfileCard({ profile, onOpen }: { profile: AccountProfile; onOpen: () => void }) {
  const work = profile.side === "work"
  const Icon = work ? Briefcase : profile.type === "business" ? Building2 : UserRound
  const line = work ? profile.categories.join(", ") : profile.company ?? `Hires ${profile.hiresFor.slice(0, 2).join(", ")}`
  return (
    <div className="flex flex-col rounded-xl border border-border bg-card p-5 transition-shadow hover:shadow-card">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted">
          <Icon className="size-5 text-foreground" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-body1 font-semibold text-foreground" title={profile.name}>
            {profile.name}
          </p>
          <p className="truncate text-body2 text-muted-foreground" title={line}>
            {line || "Nothing picked yet"}
          </p>
        </div>
        {profile.side === "work" && profile.pro.active && <Crown aria-label="Pro" className="size-4 shrink-0 text-brand" strokeWidth={2} />}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <TypeTag>{work ? WORK_TYPE_LABEL[profile.type] : HIRE_TYPE_LABEL[profile.type]}</TypeTag>
        {profile.main && <TypeTag>First profile</TypeTag>}
        {profile.side === "work" && <TypeTag>{proLabel(profile)}</TypeTag>}
      </div>

      {work && (
        <div className="mt-3">
          <StatusDot status={profile.availableForHire ? "success" : "neutral"} label={profile.availableForHire ? "Available for hire" : "Not available"} />
        </div>
      )}

      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-4">
        {work ? (
          <>
            <Count value={profile.applied} label="Applied" />
            <Count value={profile.saved} label="Saved" />
          </>
        ) : (
          <>
            <Count value={profile.posts} label="Posts" />
            <Count value={profile.hires} label="Hires" />
          </>
        )}
        <Count value={profile.rating ? `${profile.rating.toFixed(1)} ★` : profile.reviews} label={profile.rating ? `${profile.reviews} reviews` : "Reviews"} />
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        <p className="text-caption text-muted-foreground">Created {longDate(profile.createdAt)}</p>
        <Button variant="outline" size="sm" onClick={onOpen}>
          View
        </Button>
      </div>
    </div>
  )
}

function WorkDetails({ p }: { p: WorkProfile }) {
  return (
    <>
      <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
        <InfoRow label="Type" value={WORK_TYPE_LABEL[p.type]} />
        <InfoRow label="Pro" value={p.pro.active ? `${p.pro.interval} · renews ${longDate(p.pro.until!)}` : "Free"} />
        <InfoRow
          label="Available for hire"
          value={<StatusDot status={p.availableForHire ? "success" : "neutral"} label={p.availableForHire ? "Yes" : "No"} />}
        />
        <InfoRow label="Experience" value={p.yearsExperience ?? "Not given"} />
        <InfoRow label="Jobs applied for" value={p.applied} />
        <InfoRow label="Saved jobs" value={p.saved} />
        <InfoRow label="Job alerts" value={p.alerts} />
        <InfoRow label="Hires" value={p.hires} />
        <InfoRow label="Reviews" value={ratingLabel(p)} />
        <InfoRow label="Chats" value={p.chats} />
        <InfoRow label="Created" value={longDate(p.createdAt)} />
        <InfoRow label="Profile ID" value={p.id} />
      </div>
      <div className="mt-8">
        <SubSection title="Categories">
          <Pills items={p.categories} empty="No categories picked." />
        </SubSection>
        <SubSection title="Skills">
          <Pills items={p.skills} empty="No skills listed." />
        </SubSection>
        {p.cv && <CvSubSections cv={p.cv} />}
      </div>
    </>
  )
}

function HiringDetails({ p }: { p: HiringProfile }) {
  return (
    <>
      <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
        <InfoRow label="Type" value={HIRE_TYPE_LABEL[p.type]} />
        {p.company && <InfoRow label="Company" value={p.company} />}
        <InfoRow label="Jobs posted" value={p.posts} />
        <InfoRow label="Open now" value={p.openPosts} />
        <InfoRow label="Open to everyone" value={`${p.openToEveryone} of ${p.posts}`} />
        <InfoRow label="Hires" value={p.hires} />
        <InfoRow label="Reviews" value={ratingLabel(p)} />
        <InfoRow label="Chats" value={p.chats} />
        <InfoRow label="Created" value={longDate(p.createdAt)} />
        <InfoRow label="Profile ID" value={p.id} />
      </div>
      <div className="mt-8">
        <SubSection title="Hires for">
          <Pills items={p.hiresFor} empty="Nothing picked yet." />
        </SubSection>
      </div>
    </>
  )
}

/**
 * Every work and hiring profile on the account. Each card opens a dialog with that profile's own numbers; the first
 * profile on each side can also be opened in the tabs below.
 */
export function AllProfiles({ user, onOpenMain }: { user: UserAccount; onOpenMain: (side: "seeker" | "employer") => void }) {
  const work = workProfilesOf(user)
  const hire = hiringProfilesOf(user)
  const [open, setOpen] = useState<AccountProfile | null>(null)

  if (work.length + hire.length === 0) return null

  const group = (title: string, items: AccountProfile[], empty: string) => (
    <div className="mt-8 first:mt-0">
      <h3 className="heading-subsection mb-4">
        {title} <span className="font-normal text-muted-foreground">({items.length})</span>
      </h3>
      {items.length === 0 ? (
        <p className="text-body1 text-muted-foreground">{empty}</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((p) => (
            <ProfileCard key={p.id} profile={p} onOpen={() => setOpen(p)} />
          ))}
        </div>
      )}
    </div>
  )

  return (
    <section className="border-t border-border py-10">
      <h2 className="heading-section">Profiles on this account</h2>
      <p className="mt-1 text-body1 text-muted-foreground">
        Each profile has its own Pro, posts, saved jobs, chats and reviews. Login and ID belong to the account.
      </p>
      <div className="mt-6">
        {group("Work profiles", work, "No work profiles.")}
        {group("Hiring profiles", hire, "No hiring profiles.")}
      </div>

      <Dialog
        open={open !== null}
        onClose={() => setOpen(null)}
        title={open?.name}
        width="w-[680px]"
        footer={
          open && (
            <>
              <DialogTextButton onClick={() => setOpen(null)}>Close</DialogTextButton>
              {open.main && (
                <Button
                  size="lg"
                  onClick={() => {
                    onOpenMain(open.side === "work" ? "seeker" : "employer")
                    setOpen(null)
                  }}
                >
                  Open full profile
                </Button>
              )}
            </>
          )
        }
      >
        {open && (
          <div className="p-6">
            <p className={cn("text-body2 text-muted-foreground", open.summary && "mb-2")}>
              {open.side === "work" ? "Work profile" : "Hiring profile"} of {user.name}
            </p>
            {open.summary && <p className="text-body1 text-foreground">{open.summary}</p>}
            <div className="mt-4">{open.side === "work" ? <WorkDetails p={open} /> : <HiringDetails p={open} />}</div>
          </div>
        )}
      </Dialog>
    </section>
  )
}
