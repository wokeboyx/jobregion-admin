import { useEffect, useState, type ReactNode } from "react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom"
import {
  AlertTriangle,
  BadgeCheck,
  Briefcase,
  Building2,
  ExternalLink,
  Eye,
  Hand,
  MailCheck,
  Plus,
  Upload,
  ShieldCheck,
  Star,
  UserPlus,
  Users,
} from "@/components/icons"

import { Avatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SelectMenu } from "@/components/ui/select-menu"
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table"
import { PageHeader } from "@/components/page-header"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import { ReasonDialog } from "@/components/reason-dialog"
import { RowMenu } from "@/components/row-menu"
import { EmptyState, ErrorState } from "@/components/page-state"
import { cn } from "@/lib/utils"
import { usePreviewState } from "@/lib/preview-state"
import { admins } from "@/lib/mock-data"
import {
  COMPANY_SIZES,
  INDUSTRIES,
  PAGE_ROLES,
  domainOf,
  emailMatchesWebsite,
  handleError,
  longDate,
  openJobCount,
  pendingClaims,
  pendingInvites,
  type EmployerPage,
  type HandoffInvite,
  type InviteStatus,
  type PageRole,
} from "@/lib/employers-data"
import { Fact, Section, StatusDot, SubSection } from "@/screens/users/detail-parts"
import { EmployerLogo, EmployerName, HandleInput, Labelled, ManagementBadge } from "./parts"
import { textareaClass } from "./styles"
import { employerActions, isHandleTaken, useEmployers } from "./store"

const adminName = (id?: string) => admins.find((a) => a.id === id)?.name ?? "Jobs Region"
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim())

/* ---------- Profile ---------- */

type Field = "name" | "handle" | "industry" | "headquarters" | "website" | "careers" | "about"

/** Airbnb's "Personal info" row, as on a category's page: label and value, an underlined Edit, Save and Cancel in place. */
function EditableRow({
  label,
  value,
  editing,
  locked,
  readOnly,
  onEdit,
  onCancel,
  onSave,
  children,
}: {
  label: string
  value: ReactNode
  editing: boolean
  locked: boolean
  readOnly?: boolean
  onEdit: () => void
  onCancel: () => void
  onSave: () => void
  children: ReactNode
}) {
  return (
    <div className={cn("border-b border-border py-5", locked && "opacity-40")}>
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <p className="text-body1 font-medium text-foreground">{label}</p>
          {!editing && <div className="mt-1 text-body2 text-muted-foreground">{value}</div>}
        </div>
        {!readOnly && (
          <button
            type="button"
            disabled={locked}
            onClick={editing ? onCancel : onEdit}
            className="shrink-0 rounded-md px-1 text-body2 font-semibold text-foreground underline underline-offset-2 hover:bg-muted disabled:pointer-events-none"
          >
            {editing ? "Cancel" : "Edit"}
          </button>
        )}
      </div>
      {editing && (
        <form
          className="mt-4 space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            onSave()
          }}
        >
          {children}
          <Button type="submit" size="lg">
            Save
          </Button>
        </form>
      )}
    </div>
  )
}

function ProfileSection({ page }: { page: EmployerPage }) {
  const readOnly = page.management === "employer"
  const [editing, setEditing] = useState<Field | null>(null)
  const [draft, setDraft] = useState(page)
  const set = (patch: Partial<EmployerPage>) => setDraft((d) => ({ ...d, ...patch }))
  const row = (field: Field) => ({
    editing: editing === field,
    locked: editing !== null && editing !== field,
    readOnly,
    onEdit: () => {
      setDraft(page)
      setEditing(field)
    },
    onCancel: () => setEditing(null),
  })
  const save = (patch: Partial<EmployerPage>, what: string) => {
    employerActions.update(page.id, patch, what)
    setEditing(null)
  }
  const handleErr = handleError(draft.handle, (h) => isHandleTaken(h, page.id))
  const link = (url?: string) =>
    url ? (
      <a href={url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
        {url.replace(/^https?:\/\//, "")}
      </a>
    ) : (
      "Not added yet"
    )

  return (
    <Section
      title="Profile"
      description={readOnly ? `${page.name}'s team edits their profile. You can see it but not change it.` : "What people see on the hiring profile in the app and on the website."}
    >
      <div className="-mt-5">
        <EditableRow label="Company name" value={page.name} {...row("name")} onSave={() => draft.name.trim() && save({ name: draft.name.trim() }, "the company name")}>
          <Input value={draft.name} onChange={(e) => set({ name: e.target.value })} aria-label="Company name" autoFocus />
        </EditableRow>
        <EditableRow label="Handle" value={`jobsregion.com/${page.handle}`} {...row("handle")} onSave={() => !handleErr && save({ handle: draft.handle }, "the handle")}>
          <HandleInput value={draft.handle} onChange={(handle) => set({ handle })} invalid={!!handleErr} />
          <p className={cn("text-caption", handleErr ? "text-destructive" : "text-muted-foreground")}>
            {handleErr ?? "The old link sends people to the new one for 90 days."}
          </p>
        </EditableRow>
        <EditableRow
          label="Industry and size"
          value={`${page.industry} · ${page.size}`}
          {...row("industry")}
          onSave={() => save({ industry: draft.industry, size: draft.size }, "the industry and size")}
        >
          <div className="grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectMenu variant="field" aria-label="Industry" value={draft.industry} onChange={(industry) => set({ industry })} options={INDUSTRIES} />
            <SelectMenu variant="field" aria-label="Company size" value={draft.size} onChange={(size) => set({ size })} options={COMPANY_SIZES} />
          </div>
        </EditableRow>
        <EditableRow label="Headquarters" value={page.headquarters || "Not added yet"} {...row("headquarters")} onSave={() => save({ headquarters: draft.headquarters.trim() }, "the headquarters")}>
          <Input value={draft.headquarters} onChange={(e) => set({ headquarters: e.target.value })} aria-label="Headquarters" autoFocus />
        </EditableRow>
        <EditableRow label="Website" value={link(page.website)} {...row("website")} onSave={() => draft.website.trim() && save({ website: draft.website.trim() }, "the website")}>
          <Input type="url" value={draft.website} onChange={(e) => set({ website: e.target.value })} aria-label="Website" autoFocus />
        </EditableRow>
        <EditableRow
          label="Careers page"
          value={page.careersUrl ? <>{link(page.careersUrl)} · where the team copies new jobs from</> : "Not added yet"}
          {...row("careers")}
          onSave={() => save({ careersUrl: draft.careersUrl?.trim() || undefined }, "the careers page")}
        >
          <Input type="url" value={draft.careersUrl ?? ""} onChange={(e) => set({ careersUrl: e.target.value })} aria-label="Careers page" autoFocus />
        </EditableRow>
        <EditableRow
          label="About"
          value={<span className="line-clamp-2 max-w-2xl">{page.about || "Not added yet"}</span>}
          {...row("about")}
          onSave={() => save({ about: draft.about.trim() }, "the About text")}
        >
          <textarea value={draft.about} onChange={(e) => set({ about: e.target.value })} maxLength={600} aria-label="About" autoFocus className={textareaClass} />
        </EditableRow>
      </div>
    </Section>
  )
}

/* ---------- Jobs ---------- */

function JobsSection({ page }: { page: EmployerPage }) {
  const navigate = useNavigate()
  const managed = page.management === "managed"
  return (
    <Section
      title="Jobs on this profile"
      description={
        managed
          ? `${openJobCount(page)} open. The team posts them from ${page.careersUrl ? domainOf(page.careersUrl) + "'s careers page" : "the employer's careers page"}.`
          : `${openJobCount(page)} open. ${page.name}'s team posts their own jobs now.`
      }
      action={
        managed && (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => navigate(`/jobs/bulk?employer=${page.id}`)}>
              <Upload />
              Upload CSV
            </Button>
            <Button variant="outline" onClick={() => navigate(`/jobs/new?employer=${page.id}`)}>
              <Plus />
              Post a job for {page.name}
            </Button>
          </div>
        )
      }
    >
      {page.jobs.length === 0 ? (
        <div className="rounded-xl border border-border py-12 text-center">
          <p className="heading-card">No jobs yet</p>
          <p className="mt-1 text-body2 text-muted-foreground">Post the first one from their careers page.</p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Job</TableHead>
              <TableHead>Posted</TableHead>
              <TableHead className="text-right">Applicants</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {page.jobs.map((j) => (
              <TableRow key={j.id} onClick={j.jobId ? () => navigate(`/jobs/${j.jobId}`) : undefined} className={cn(j.jobId && "cursor-pointer")}>
                <TableCell>
                  <p className="text-body2 font-semibold text-foreground">{j.title}</p>
                  <p className="text-caption text-muted-foreground">
                    {j.employment} · {j.location}
                  </p>
                </TableCell>
                <TableCell className="whitespace-nowrap">{longDate(j.posted)}</TableCell>
                <TableCell className="text-right tabular-nums text-foreground">{j.applicants.toLocaleString()}</TableCell>
                <TableCell>
                  <StatusDot status={j.status === "Open" ? "success" : "neutral"} label={j.status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Section>
  )
}

/* ---------- Page admins ---------- */

function AdminsSection({ page }: { page: EmployerPage }) {
  const managed = page.management === "managed"
  const team = page.managerIds.map((id) => admins.find((a) => a.id === id)).filter((a) => !!a)
  return (
    <Section
      title="Page admins"
      description={
        managed
          ? "Only the Jobs Region team can edit this profile. The employer's staff are added when you hand it off."
          : `${page.name}'s staff run the profile. Jobs Region keeps read-only access to help them.`
      }
    >
      <ul className="divide-y divide-border border-y border-border">
        {managed
          ? team.map((a) => (
              <li key={a.id} className="flex items-center gap-4 py-4">
                <Avatar name={a.name} className="size-10 text-body2" />
                <div className="min-w-0 flex-1">
                  <p className="text-body1 font-semibold text-foreground">{a.name}</p>
                  <p className="truncate text-body2 text-muted-foreground">{a.email}</p>
                </div>
                <span className="text-body2 text-foreground">{a.id === page.createdById ? "Created the profile" : "Jobs Region team"}</span>
              </li>
            ))
          : page.admins.map((a) => (
              <li key={a.id} className="flex items-center gap-4 py-4">
                <Avatar name={a.name} className="size-10 text-body2" />
                <div className="min-w-0 flex-1">
                  <p className="text-body1 font-semibold text-foreground">{a.name}</p>
                  <p className="truncate text-body2 text-muted-foreground">
                    {a.email} · since {longDate(a.since)}
                  </p>
                </div>
                <span className="text-body2 font-semibold text-foreground">{a.role}</span>
              </li>
            ))}
        {!managed && (
          <li className="flex items-center gap-4 py-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-info/10 text-info">
              <Eye className="size-5" strokeWidth={1.75} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-body1 font-semibold text-foreground">Jobs Region support</p>
              <p className="text-body2 text-muted-foreground">Can see the profile and its jobs to help when asked. Can't edit or post.</p>
            </div>
            <span className="text-body2 text-foreground">Read-only</span>
          </li>
        )}
      </ul>
    </Section>
  )
}

/* ---------- Hand-off ---------- */

const INVITE_DOT: Record<InviteStatus, { status: "warning" | "success" | "neutral"; label: string }> = {
  sent: { status: "warning", label: "Invite sent" },
  accepted: { status: "success", label: "Accepted" },
  cancelled: { status: "neutral", label: "Cancelled" },
}

function InviteForm({ page }: { page: EmployerPage }) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<PageRole>("Owner")
  const [tried, setTried] = useState(false)
  const [sent, setSent] = useState<string | null>(null)
  const site = domainOf(page.website)
  const emailErr = !email.trim() ? "Add their work email" : !isEmail(email) ? "Check the email address" : undefined
  const nameErr = !name.trim() ? "Add their name" : undefined
  const offDomain = !emailErr && site && !emailMatchesWebsite(email, page.website)

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        setTried(true)
        if (emailErr || nameErr) return
        employerActions.sendInvite(page.id, { name, email, role })
        setSent(email.trim())
        setName("")
        setEmail("")
        setRole("Owner")
        setTried(false)
      }}
      className="rounded-xl border border-border p-6"
    >
      <p className="heading-card">Invite someone from {page.name}</p>
      <p className="mt-1 text-body2 text-muted-foreground">They get an email with a link to sign in and accept. Invites last 14 days.</p>
      <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Labelled label="Name" htmlFor="inv-name" error={tried ? nameErr : undefined}>
          <Input id="inv-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Adaeze Okafor" />
        </Labelled>
        <Labelled
          label="Work email"
          htmlFor="inv-email"
          error={tried ? emailErr : undefined}
          warning={
            offDomain ? (
              <span className="inline-flex items-start gap-1.5">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                This isn't a {site} address. Check they really work at {page.name} before you send it.
              </span>
            ) : undefined
          }
          hint={site ? `Should end in @${site}` : undefined}
        >
          <Input id="inv-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={site ? `name@${site}` : "name@company.com"} />
        </Labelled>
      </div>
      <div className="mt-5">
        <p className="mb-2 text-sm font-semibold text-foreground">Role on the profile</p>
        <div role="radiogroup" aria-label="Role" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {PAGE_ROLES.map((r) => (
            <label
              key={r.value}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl border p-4",
                role === r.value ? "border-foreground outline-1 outline-foreground" : "border-input hover:border-foreground",
              )}
            >
              <input type="radio" name="invite-role" checked={role === r.value} onChange={() => setRole(r.value)} className="mt-1 accent-foreground" />
              <span>
                <span className="block text-body2 font-semibold text-foreground">{r.label}</span>
                <span className="block text-caption text-muted-foreground">{r.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg">
          <UserPlus />
          Send invite
        </Button>
        {sent && (
          <p className="flex items-center gap-2 text-body2 text-success">
            <MailCheck className="size-4" />
            Invite sent to {sent}
          </p>
        )}
      </div>
    </form>
  )
}

function InvitesTable({ page, invites }: { page: EmployerPage; invites: HandoffInvite[] }) {
  const [cancelling, setCancelling] = useState<HandoffInvite | null>(null)
  const managed = page.management === "managed"
  return (
    <>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Person</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Expires</TableHead>
            <TableHead className="w-12" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {invites.map((i) => {
            const dot = INVITE_DOT[i.status]
            return (
              <TableRow key={i.id}>
                <TableCell>
                  <p className="text-body2 font-semibold text-foreground">{i.name}</p>
                  <p className="text-caption text-muted-foreground">
                    {i.email} · sent {i.resentAt ? `again ${longDate(i.resentAt)}` : longDate(i.sentAt)} by {adminName(i.sentById)}
                  </p>
                </TableCell>
                <TableCell className="text-foreground">{i.role}</TableCell>
                <TableCell>
                  <StatusDot status={dot.status} label={dot.label} />
                  {i.status === "sent" && managed && (
                    <button
                      type="button"
                      onClick={() => employerActions.acceptInvite(page.id, i)}
                      className="mt-1 text-caption text-muted-foreground underline underline-offset-2 hover:text-foreground"
                    >
                      Mark as accepted (demo)
                    </button>
                  )}
                </TableCell>
                <TableCell className="whitespace-nowrap">{i.status === "sent" ? longDate(i.expiresAt) : "–"}</TableCell>
                <TableCell className="text-right">
                  {i.status === "sent" && (
                    <RowMenu
                      items={[
                        { label: "Resend invite", onSelect: () => employerActions.resendInvite(page.id, i) },
                        { label: "Cancel invite", destructive: true, onSelect: () => setCancelling(i) },
                      ]}
                    />
                  )}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      <ConfirmationDialog
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        tone="destructive"
        title="Cancel this invite?"
        description={`The link in ${cancelling?.name ?? "their"}'s email stops working. Jobs Region keeps running the profile.`}
        confirmLabel="Cancel invite"
        cancelLabel="Keep it"
        onConfirm={() => cancelling && employerActions.cancelInvite(page.id, cancelling)}
      />
    </>
  )
}

function ClaimRequests({ page }: { page: EmployerPage }) {
  const [declining, setDeclining] = useState<string | null>(null)
  const claims = pendingClaims(page)
  const claim = claims.find((c) => c.id === declining)
  if (claims.length === 0) return null
  return (
    <SubSection title={`Claim requests (${claims.length})`}>
      <p className="-mt-2 mb-4 text-body2 text-muted-foreground">
        Asked from the app or website to take over this profile. Approving sends them an invite as Owner.
      </p>
      <ul className="space-y-3">
        {claims.map((c) => {
          const matches = emailMatchesWebsite(c.email, page.website)
          return (
            <li key={c.id} className="rounded-xl border border-border p-5">
              <div className="flex flex-wrap items-start gap-4">
                <Avatar name={c.name} className="size-12 text-body1" />
                <div className="min-w-0 flex-1">
                  <p className="text-body1 font-semibold text-foreground">{c.name}</p>
                  <p className="text-body2 text-foreground">{c.jobTitle}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-body2 text-muted-foreground">
                    <span>{c.email}</span>
                    {matches ? (
                      <span className="inline-flex items-center gap-1 text-success">
                        <BadgeCheck className="size-4" /> Matches {domainOf(page.website)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-warning">
                        <AlertTriangle className="size-4" /> Not a {domainOf(page.website)} address
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-caption text-muted-foreground">
                    Asked {longDate(c.date)} from the {c.from.toLowerCase()}
                  </p>
                  {c.message && <p className="mt-3 max-w-2xl text-body2 text-foreground">“{c.message}”</p>}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button variant="ghost" onClick={() => setDeclining(c.id)}>
                    Decline
                  </Button>
                  <Button onClick={() => employerActions.approveClaim(page.id, c)}>Approve and invite</Button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      <ConfirmationDialog
        open={!!claim}
        onClose={() => setDeclining(null)}
        tone="destructive"
        title={`Decline ${claim?.name ?? "this request"}?`}
        description="We email them to say we couldn't confirm they can run the profile, and to reply from a work email if they think that's wrong."
        confirmLabel="Decline request"
        onConfirm={() => claim && employerActions.declineClaim(page.id, claim)}
      />
    </SubSection>
  )
}

function HandoffSection({ page }: { page: EmployerPage }) {
  const [takingBack, setTakingBack] = useState(false)
  const managed = page.management === "managed"
  const invites = page.invites
  const owner = page.admins.find((a) => a.role === "Owner") ?? page.admins[0]

  if (!managed) {
    return (
      <Section title="Hand-off" description={page.handedOffAt ? `Handed off on ${longDate(page.handedOffAt)}.` : `${page.name} set up this profile themselves.`}>
        <div className="rounded-xl border border-border p-6">
          <div className="flex flex-wrap items-start gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-success/12 text-success">
              <Building2 className="size-5" strokeWidth={1.75} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="heading-card">Run by the employer</p>
              <p className="mt-1 max-w-2xl text-body2 text-muted-foreground">
                {owner ? `${owner.name} (${owner.email}) owns the profile. ` : ""}It shows as a verified business, with no Managed by Jobs Region badge. Jobs Region has
                read-only access for support.
              </p>
            </div>
            {page.handedOffAt && (
              <Button variant="outline" onClick={() => setTakingBack(true)}>
                Take back management
              </Button>
            )}
          </div>
        </div>
        {invites.length > 0 && (
          <SubSection title="Invite history">
            <InvitesTable page={page} invites={invites} />
          </SubSection>
        )}
        <ReasonDialog
          open={takingBack}
          onClose={() => setTakingBack(false)}
          title={`Take back ${page.name}?`}
          description={`${page.name}'s staff lose admin access and the profile shows "Managed by Jobs Region" again. Jobs, followers and reviews stay. We email the Owner to say why.`}
          reasons={["The employer asked us to", "Their staff have left the company", "The page broke our rules", "Something else"]}
          confirmLabel="Take back management"
          successTitle="Jobs Region runs this profile again"
          successDescription="The employer's staff have been removed as admins and the Owner has been emailed."
          onSubmit={(reason, details) => employerActions.takeBack(page.id, [reason, details.trim()].filter(Boolean).join(". "))}
        />
      </Section>
    )
  }

  return (
    <Section
      title="Hand off to the employer"
      description={`When ${page.name} is ready to run this profile, invite their staff. The first person to accept becomes the Owner.`}
    >
      <div className="grid grid-cols-1 gap-6 rounded-xl bg-muted p-6 sm:grid-cols-2">
        <Fact icon={Users} title="Their staff become admins">
          The people you invite edit the profile and post jobs themselves.
        </Fact>
        <Fact icon={Briefcase} title="Everything stays">
          Open jobs, {page.followers.toLocaleString()} followers and reviews move with the profile.
        </Fact>
        <Fact icon={ShieldCheck} title="The badge goes">
          It shows as a verified business run by {page.name}, not Managed by Jobs Region.
        </Fact>
        <Fact icon={Eye} title="We keep support access">
          Jobs Region can see the profile to help, and can take it back if needed.
        </Fact>
      </div>

      <div className="mt-8 space-y-8">
        <ClaimRequests page={page} />

        {invites.length > 0 && (
          <SubSection title={`Invites (${pendingInvites(page).length} waiting)`}>
            <InvitesTable page={page} invites={invites} />
          </SubSection>
        )}

        <InviteForm page={page} />
      </div>
    </Section>
  )
}

/* ---------- Activity ---------- */

function ActivitySection({ page }: { page: EmployerPage }) {
  const [all, setAll] = useState(false)
  const items = all ? page.activity : page.activity.slice(0, 5)
  return (
    <Section
      title="Activity"
      description="Everything done on this profile. It's also in the audit log."
      action={
        <Link to="/audit-log" className="text-body2 font-semibold text-foreground underline underline-offset-2">
          Open audit log
        </Link>
      }
    >
      <ol className="divide-y divide-border border-y border-border">
        {items.map((a) => (
          <li key={a.id} className="flex items-start gap-4 py-4">
            {a.adminId ? <Avatar name={adminName(a.adminId)} className="size-8 text-caption" /> : <EmployerLogo page={page} className="size-8 rounded-lg text-[10px]" />}
            <div className="min-w-0 flex-1">
              <p className="text-body2 text-foreground">{a.text}</p>
              <p className="text-caption text-muted-foreground">
                {a.adminId ? adminName(a.adminId) : "From the employer"} · {longDate(a.at)}, {a.at.slice(11)}
              </p>
            </div>
          </li>
        ))}
      </ol>
      {page.activity.length > 5 && (
        <button type="button" onClick={() => setAll((x) => !x)} className="mt-4 text-body2 font-semibold text-foreground underline underline-offset-2">
          {all ? "Show less" : `Show all ${page.activity.length}`}
        </button>
      )}
    </Section>
  )
}

/* ---------- Page ---------- */

function StatusCard({ page }: { page: EmployerPage }) {
  const managed = page.management === "managed"
  const claims = pendingClaims(page).length
  const invites = pendingInvites(page).length
  return (
    <aside className="lg:sticky lg:top-28 lg:self-start">
      <div className="rounded-3xl bg-card p-6 shadow-[0_6px_16px_rgb(0_0_0/0.12)]">
        <div className="flex items-center gap-4">
          <EmployerLogo page={page} size="md" />
          <div className="min-w-0">
            <EmployerName page={page} className="heading-card" />
            <p className="truncate text-body2 text-muted-foreground">jobsregion.com/{page.handle}</p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-3 divide-x divide-border border-y border-border py-4 text-center">
          <div>
            <p className="text-h5 font-bold text-foreground">{openJobCount(page)}</p>
            <p className="text-caption text-muted-foreground">Open jobs</p>
          </div>
          <div>
            <p className="text-h5 font-bold text-foreground">{page.followers.toLocaleString()}</p>
            <p className="text-caption text-muted-foreground">Followers</p>
          </div>
          <div>
            <p className="flex items-center justify-center gap-1 text-h5 font-bold text-foreground">
              {page.rating ? (
                <>
                  {page.rating.toFixed(1)} <Star className="size-4 fill-foreground" />
                </>
              ) : (
                page.reviews
              )}
            </p>
            <p className="text-caption text-muted-foreground">{page.reviews} review{page.reviews === 1 ? "" : "s"}</p>
          </div>
        </div>
        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-body2 text-muted-foreground">Runs the profile</span>
            <ManagementBadge management={page.management} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-body2 text-muted-foreground">Hand-off</span>
            {managed ? (
              invites ? (
                <StatusDot status="warning" label={invites === 1 ? "Invite sent" : `${invites} invites sent`} />
              ) : claims ? (
                <StatusDot status="warning" label={claims === 1 ? "1 claim request" : `${claims} claim requests`} />
              ) : (
                <StatusDot status="neutral" label="Not started" />
              )
            ) : (
              <StatusDot status="success" label={page.handedOffAt ? `Done ${longDate(page.handedOffAt)}` : "Not needed"} />
            )}
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-body2 text-muted-foreground">Created</span>
            <span className="text-body2 text-foreground">
              {longDate(page.createdAt)}
              {page.createdById && ` by ${adminName(page.createdById).split(" ")[0]}`}
            </span>
          </div>
        </div>
      </div>
      <a
        href={`https://jobsregion.com/${page.handle}`}
        target="_blank"
        rel="noreferrer"
        className="mt-4 flex items-center justify-center gap-1.5 rounded-md py-2 text-body2 font-semibold text-foreground underline underline-offset-2 hover:bg-muted"
      >
        View on jobsregion.com <ExternalLink className="size-4" />
      </a>
    </aside>
  )
}

function EmployerDetailPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const employers = useEmployers()
  const page = employers.find((e) => e.id === id)
  const { state: previewState, setState: setPreviewState } = usePreviewState()
  const back = { to: "/employers", label: "Back to employers" }
  const section = params.get("section")

  useEffect(() => {
    if (section) document.getElementById(section)?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [section, id])

  if (!page) {
    return (
      <div>
        <PageHeader title="Employer" back={back} />
        <EmptyState icon={Building2} title="Hiring profile not found" description="It may have been removed, or the link is wrong." />
      </div>
    )
  }

  const managed = page.management === "managed"
  const claims = pendingClaims(page).length

  return (
    <div>
      <PageHeader
        title={
          <span className="flex items-center gap-4">
            <EmployerLogo page={page} size="md" />
            <EmployerName page={page} />
          </span>
        }
        back={back}
        actions={
          managed ? (
            <Button variant="brand" onClick={() => navigate(`/jobs/new?employer=${page.id}`)}>
              Post a job for {page.name}
            </Button>
          ) : undefined
        }
      />

      {previewState === "error" ? (
        <ErrorState onRetry={() => setPreviewState("default")} />
      ) : (
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_360px] xl:gap-20">
          <div className="min-w-0">
            <div className={cn("mb-10 flex items-start gap-4 rounded-xl p-5", managed ? "bg-info/8" : "bg-muted")}>
              {managed ? <ShieldCheck className="mt-0.5 size-6 shrink-0 text-info" strokeWidth={1.75} /> : <Building2 className="mt-0.5 size-6 shrink-0 text-foreground" strokeWidth={1.75} />}
              <div className="min-w-0 flex-1">
                <ManagementBadge management={page.management} />
                <p className="mt-2 text-body1 text-foreground">
                  {managed
                    ? "Jobs Region runs this profile. Jobs are posted by our team from the employer's careers page."
                    : `${page.name}'s team runs this profile and posts their own jobs. Jobs Region has read-only access for support.`}
                </p>
                {managed && claims > 0 && (
                  <a href="#handoff" onClick={(e) => (e.preventDefault(), document.getElementById("handoff")?.scrollIntoView({ behavior: "smooth" }))} className="mt-2 inline-flex items-center gap-1.5 text-body2 font-semibold text-brand underline underline-offset-2">
                    <Hand className="size-4" />
                    {claims === 1 ? "Someone from the company asked to take it over" : `${claims} people asked to take it over`}
                  </a>
                )}
              </div>
            </div>

            <ProfileSection key={`${page.id}-${page.management}`} page={page} />
            <JobsSection page={page} />
            <AdminsSection page={page} />
            <div id="handoff" className="scroll-mt-28">
              <HandoffSection page={page} />
            </div>
            <ActivitySection page={page} />
          </div>
          <StatusCard page={page} />
        </div>
      )}
    </div>
  )
}

export default EmployerDetailPage
