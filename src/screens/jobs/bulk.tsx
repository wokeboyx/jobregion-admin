import { useId, useMemo, useState, type ReactNode } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { Check, ChevronRight, CircleAlert, CircleCheck, Download, FileSpreadsheet } from "@/components/icons"

import { PageHeader } from "@/components/page-header"
import { PillTabs } from "@/components/pill-tabs"
import { Button } from "@/components/ui/button"
import { Dialog, DialogTextButton } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { SelectMenu } from "@/components/ui/select-menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import { EmployerLogo } from "@/screens/employers/parts"
import { useCategories } from "@/screens/categories/store"
import { useEmployers } from "@/screens/employers/store"
import { cn } from "@/lib/utils"
import { naira, users } from "@/lib/mock-data"
import {
  COLUMNS,
  MAX_FILE_MB,
  MAX_ROWS,
  SPECS,
  checkRow,
  downloadCsv,
  openCategories,
  optionsFor,
  problems,
  readJobsCsv,
  specOf,
  templateCsv,
  toDraft,
  toIso,
  valuesCsv,
  type CheckedRow,
  type Column,
  type Poster,
  type UploadRow,
  type Values,
} from "@/lib/job-csv"
import { fmtDate, publishJob, type Draft } from "@/screens/post-job/draft"

type Upload = { name: string; rows: UploadRow[]; extra: string[] }
type FileError = { text: string; missing?: string[] }
type Show = "all" | "fix" | "ready"

const moneyLabel = (v: Values) => {
  const min = Number(v.salary_min.replace(/\D/g, ""))
  const max = Number(v.salary_max.replace(/\D/g, ""))
  if (!min) return v.salary_min.trim() || "—"
  return max && max !== min ? `${naira(min)} – ${naira(max)}` : naira(min)
}

/**
 * Post many professional jobs at once from a CSV. Admins choose who the jobs are posted as and whether they go live or to
 * the review queue, download the template, fill it in and upload it. Every row is checked against the same dropdowns
 * "Post a job" uses (category, subcategory, employment type, work arrangement, state, years of experience); rows with
 * problems are listed with what's wrong, and can be fixed right there with the same dropdowns. Only rows that pass are posted.
 */
function BulkJobsPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const cats = useCategories()
  const employerPages = useEmployers()
  const managed = useMemo(() => employerPages.filter((e) => e.management === "managed"), [employerPages])
  const employerUsers = useMemo(() => users.filter((u) => u.roles.includes("Employer") && !u.removed), [])

  const fromEmployer = managed.find((e) => e.id === params.get("employer"))
  const [postAs, setPostAs] = useState<NonNullable<Draft["postAs"]>>(fromEmployer ? "employer" : "official")
  const [employerId, setEmployerId] = useState(fromEmployer?.id ?? "")
  const [userId, setUserId] = useState("")
  const [publish, setPublish] = useState<Draft["publish"]>("open")

  const [upload, setUpload] = useState<Upload>()
  const [error, setError] = useState<FileError>()
  const [show, setShow] = useState<Show>("all")
  const [editing, setEditing] = useState<number>()
  const [confirm, setConfirm] = useState(false)
  const [done, setDone] = useState<{ n: number; publish: Draft["publish"]; skipped: number; employerId?: string }>()

  const poster: Poster | undefined =
    postAs === "official" ? { postAs } : postAs === "employer" ? (employerId ? { postAs, employerId } : undefined) : userId ? { postAs, userId } : undefined
  const posterName =
    postAs === "official" ? "Jobs Region" : postAs === "employer" ? (managed.find((e) => e.id === employerId)?.name ?? "") : (users.find((u) => u.id === userId)?.name ?? "")

  const checked = useMemo(() => (upload?.rows ?? []).map((r) => checkRow(r.values, r.line, cats)), [upload, cats])
  const ready = checked.filter((r) => r.ok)
  const bad = checked.length - ready.length

  const read = async (f: File) => {
    setError(undefined)
    if (/\.(xlsx|xls|numbers|ods)$/i.test(f.name))
      return setError({ text: `“${f.name}” is a spreadsheet file, not a CSV. In Excel choose File > Save As > CSV UTF-8 (in Google Sheets: File > Download > Comma-separated values), then upload that file.` })
    if (!/\.csv$/i.test(f.name) && f.type !== "text/csv") return setError({ text: `“${f.name}” isn’t a CSV file. Save the spreadsheet as CSV and upload it.` })
    if (f.size > MAX_FILE_MB * 1024 * 1024) return setError({ text: `That file is over ${MAX_FILE_MB} MB. Upload up to ${MAX_ROWS} jobs at a time.` })
    const r = readJobsCsv(await f.text())
    if (!r.ok) return setError({ text: r.error, missing: r.missing })
    setUpload({ name: f.name, rows: r.rows, extra: r.extra })
    setShow(r.rows.some((x) => !checkRow(x.values, x.line, cats).ok) ? "fix" : "all")
    window.scrollTo({ top: 0 })
  }

  const reset = () => {
    setUpload(undefined)
    setError(undefined)
    setDone(undefined)
    setEditing(undefined)
    window.scrollTo({ top: 0 })
  }

  const post = () => {
    if (!poster) return
    for (const r of ready) publishJob(toDraft(r, poster, publish))
    setDone({ n: ready.length, publish, skipped: bad, employerId: poster.employerId })
    setConfirm(false)
    window.scrollTo({ top: 0 })
  }

  const saveRow = (line: number, values: Values | undefined) =>
    setUpload((u) => u && { ...u, rows: values ? u.rows.map((r) => (r.line === line ? { ...r, values } : r)) : u.rows.filter((r) => r.line !== line) })

  const back = { to: params.get("employer") && fromEmployer ? `/employers/${fromEmployer.id}` : "/jobs", label: "Back" }

  /* ── Done ── */
  if (done)
    return (
      <div className="mx-auto flex max-w-[480px] flex-col items-center gap-6 py-20 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-success/10 text-success">
          <CircleCheck className="size-9" strokeWidth={1.5} />
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="heading-page">
            {done.n} {done.n === 1 ? "job" : "jobs"} {done.publish === "open" ? "published" : "sent to review"}
          </h1>
          <p className="text-body1 text-muted-foreground">
            {done.publish === "open" ? "They’re live now as Open." : "They’re in Needs review, ready to approve one by one or in bulk."}
            {done.skipped > 0 && ` The ${done.skipped} ${done.skipped === 1 ? "row" : "rows"} that needed fixing weren’t posted: fix ${done.skipped === 1 ? "it" : "them"} in the file and upload again.`}
          </p>
        </div>
        <div className="flex w-full flex-col gap-2">
          <Button size="lg" onClick={() => navigate(done.employerId ? `/employers/${done.employerId}` : "/jobs")}>
            {done.employerId ? "Go to the hiring profile" : "Go to Jobs"}
          </Button>
          <Button variant="ghost" size="lg" onClick={reset}>
            Upload another file
          </Button>
        </div>
      </div>
    )

  /* ── Review ── */
  if (upload) {
    const shown = checked.filter((r) => show === "all" || bad === 0 || ready.length === 0 || (show === "ready" ? r.ok : !r.ok))
    const editRow = checked.find((r) => r.line === editing)
    return (
      <div className="pb-28">
        <PageHeader
          back={{ to: back.to, label: back.label }}
          title="Check the jobs"
          description={
            <span className="flex min-w-0 items-center gap-2">
              <FileSpreadsheet className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{upload.name}</span>
              <span aria-hidden>·</span>
              <span className="shrink-0">
                {checked.length} {checked.length === 1 ? "job" : "jobs"}
              </span>
            </span>
          }
        />

        <div className={cn("mb-6 flex items-start gap-3 rounded-xl p-5", bad ? "bg-warning/10" : "bg-success/10")} role="status">
          {bad ? <CircleAlert className="mt-0.5 size-6 shrink-0 text-foreground" aria-hidden /> : <CircleCheck className="mt-0.5 size-6 shrink-0 text-success" aria-hidden />}
          <div className="flex flex-col gap-1">
            <p className="heading-card">
              {ready.length} ready to post{bad > 0 && `, ${bad} ${bad === 1 ? "needs" : "need"} fixing`}
            </p>
            <p className="text-body2 text-foreground">
              {bad === 0
                ? `Everything passes the same checks as “Post a job”. They’ll be posted as ${posterName || "Jobs Region"}.`
                : ready.length
                  ? `Open a row to fix it with the dropdowns, or post the ${ready.length} that ${ready.length === 1 ? "is" : "are"} ready and fix the rest later. Rows that need fixing aren’t posted.`
                  : "None of the rows can be posted yet. Open a row to see what’s wrong and fix it with the dropdowns."}
            </p>
          </div>
        </div>

        {upload.extra.length > 0 && (
          <p className="mb-4 text-body2 text-muted-foreground">
            We ignored {upload.extra.length === 1 ? "a column" : "some columns"} that aren’t in the template: {upload.extra.join(", ")}.
          </p>
        )}

        {bad > 0 && ready.length > 0 && (
          <PillTabs
            className="mb-4"
            value={show}
            onChange={setShow}
            options={[
              { key: "all", label: "All", count: checked.length },
              { key: "fix", label: "Need fixing", count: bad },
              { key: "ready", label: "Ready", count: ready.length },
            ]}
          />
        )}

        <div className="overflow-hidden rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-16">Row</TableHead>
                <TableHead>Job</TableHead>
                <TableHead>Where</TableHead>
                <TableHead>Pay per month</TableHead>
                <TableHead>Closes</TableHead>
                <TableHead>Check</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((r) => (
                <ReviewRow key={r.line} r={r} onOpen={() => setEditing(r.line)} />
              ))}
            </TableBody>
          </Table>
        </div>

        <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card left-[272px]">
          <div className="flex items-center justify-between gap-4 px-8 py-4">
            <button type="button" onClick={reset} className="-mx-2 rounded-md px-2 py-1.5 text-body1 font-semibold text-foreground underline underline-offset-4 hover:bg-muted">
              Upload a different file
            </button>
            <div className="flex min-w-0 items-center gap-4">
              {posterName && <p className="hidden min-w-0 truncate text-body2 text-muted-foreground md:block">Posting as {posterName}</p>}
              <Button size="lg" className="min-w-[160px]" disabled={!ready.length || !poster} onClick={() => setConfirm(true)}>
                {!ready.length ? "Nothing to post" : publish === "open" ? `Publish ${ready.length} ${ready.length === 1 ? "job" : "jobs"}` : `Send ${ready.length} to review`}
              </Button>
            </div>
          </div>
        </footer>

        <RowEditor key={editing} row={editRow} cats={cats} onClose={() => setEditing(undefined)} onSave={(v) => (saveRow(editRow!.line, v), setEditing(undefined))} />

        <ConfirmationDialog
          open={confirm}
          onClose={() => setConfirm(false)}
          onConfirm={post}
          title={publish === "open" ? `Publish ${ready.length} ${ready.length === 1 ? "job" : "jobs"}?` : `Send ${ready.length} ${ready.length === 1 ? "job" : "jobs"} to review?`}
          description={`${publish === "open" ? "They go live straight away as Open" : "They wait in Needs review until someone approves them"}, posted as ${posterName}.${bad ? ` The ${bad} ${bad === 1 ? "row" : "rows"} that need fixing are left out.` : ""}`}
          confirmLabel={publish === "open" ? "Publish" : "Send to review"}
        />
      </div>
    )
  }

  /* ── Start ── */
  return (
    <div className="pb-16">
      <PageHeader
        back={back}
        title="Upload jobs from a CSV"
        description="Post many professional jobs at once. Fill in the template, one job per row, and upload it. Every row is checked against the same dropdowns as Post a job before anything goes live."
      />
      <ol className="flex max-w-[720px] flex-col gap-10">
        <Step n={1} title="Who is posting these jobs?">
          <div role="radiogroup" aria-label="Post as" className="flex flex-col gap-3">
            <Choice on={postAs === "official"} onClick={() => setPostAs("official")} title="Jobs Region">
              Official listings from the team, with the verified tick.
            </Choice>
            <Choice on={postAs === "employer"} onClick={() => setPostAs("employer")} title="A hiring profile we manage">
              For employers who aren’t on Jobs Region yet. The jobs show on their page.
            </Choice>
            {postAs === "employer" && (
              <div className="flex flex-col gap-1.5 pl-1">
                <span className="text-body2 font-semibold text-foreground">Hiring profile</span>
                {managed.length === 0 ? (
                  <p className="text-body2 text-muted-foreground">
                    No managed profiles yet. <Link to="/employers/new" className="font-semibold text-foreground underline underline-offset-2">Create one</Link> first.
                  </p>
                ) : (
                  <SelectMenu
                    variant="field"
                    aria-label="Hiring profile"
                    value={employerId}
                    onChange={setEmployerId}
                    placeholder="Choose a hiring profile"
                    options={managed.map((e) => ({ value: e.id, label: e.name }))}
                  />
                )}
                {employerId && managed.find((e) => e.id === employerId) && (
                  <span className="mt-1 flex items-center gap-2 text-body2 text-muted-foreground">
                    <EmployerLogo page={managed.find((e) => e.id === employerId)!} size="sm" className="size-7 text-[10px]" />
                    {managed.find((e) => e.id === employerId)!.name}
                  </span>
                )}
              </div>
            )}
            <Choice on={postAs === "user"} onClick={() => setPostAs("user")} title="On behalf of an employer user">
              The jobs show under their account and they get the messages.
            </Choice>
            {postAs === "user" && (
              <div className="flex flex-col gap-1.5 pl-1">
                <span className="text-body2 font-semibold text-foreground">Employer</span>
                <SelectMenu
                  variant="field"
                  aria-label="Employer"
                  value={userId}
                  onChange={setUserId}
                  placeholder="Choose an employer"
                  options={employerUsers.map((u) => ({ value: u.id, label: u.name }))}
                />
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2 pt-2">
            <p className="text-body2 font-semibold text-foreground">When the jobs are posted</p>
            <div role="radiogroup" aria-label="When the jobs are posted" className="grid gap-3 sm:grid-cols-2">
              <Choice on={publish === "open"} onClick={() => setPublish("open")} title="Publish now">
                Goes live as Open straight away.
              </Choice>
              <Choice on={publish === "review"} onClick={() => setPublish("review")} title="Send to review">
                Waits in Needs review for approval.
              </Choice>
            </div>
          </div>
        </Step>

        <Step n={2} title="Download the template">
          <p>A CSV with the columns we need and two example jobs. Replace the examples with the real jobs.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="lg" onClick={() => downloadCsv("jobs-region-bulk-jobs-template.csv", templateCsv(cats))}>
              <Download /> Download template (CSV)
            </Button>
            <Button variant="ghost" size="lg" onClick={() => downloadCsv("jobs-region-allowed-values.csv", valuesCsv(cats))}>
              <Download /> Allowed values (CSV)
            </Button>
          </div>
        </Step>

        <Step n={3} title="Fill it in">
          <p>
            Open it in Excel or Google Sheets. Keep the first row as it is, add one job per row, up to {MAX_ROWS}, then save as CSV. A CSV can’t hold dropdowns, so check the dropdown columns against the lists below; the next screen checks every cell and
            gives you the same dropdowns to fix anything that doesn’t match.
          </p>
          <Guide cats={cats} />
        </Step>

        <Step n={4} title="Upload it">
          <DropZone onFile={read} disabled={!poster} />
          {!poster && <p className="text-body2 text-muted-foreground">Choose who is posting the jobs in step 1 first.</p>}
          {error && (
            <div role="alert" className="flex items-start gap-3 rounded-xl bg-destructive/10 p-4 text-body2 text-foreground">
              <CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
              <div className="flex flex-col gap-2">
                <p>{error.text}</p>
                {error.missing && error.missing.length > 0 && (
                  <p>
                    Missing: <span className="font-semibold">{error.missing.join(", ")}</span>
                  </p>
                )}
              </div>
            </div>
          )}
        </Step>
      </ol>
    </div>
  )
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-4">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-body2 font-bold text-white" aria-hidden>
        {n}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-3 pt-0.5 text-body1 text-muted-foreground">
        <h2 className="heading-card text-foreground">
          <span className="sr-only">Step {n}: </span>
          {title}
        </h2>
        {children}
      </div>
    </li>
  )
}

function Choice({ on, onClick, title, children }: { on: boolean; onClick: () => void; title: string; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onClick}
      className={cn(
        "flex w-full flex-col gap-0.5 rounded-xl p-4 text-left transition-colors",
        on ? "bg-muted outline-2 -outline-offset-2 outline-foreground" : "outline-1 -outline-offset-1 outline-input hover:outline-2 hover:-outline-offset-2 hover:outline-foreground",
      )}
    >
      <span className="text-body1 font-semibold text-foreground">{title}</span>
      <span className="text-body2 text-muted-foreground">{children}</span>
    </button>
  )
}

/** "How to fill it in": what each column takes, and every value the dropdown columns accept. */
function Guide({ cats }: { cats: ReturnType<typeof useCategories> }) {
  const dropdowns = SPECS.filter((s) => s.kind === "select" && s.col !== "subcategory")
  const empty = Object.fromEntries(COLUMNS.map((c) => [c, ""])) as Values
  return (
    <details className="group rounded-xl border border-input open:border-foreground">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-body1 font-semibold text-foreground [&::-webkit-details-marker]:hidden">
        How to fill it in
        <ChevronRight className="size-4 transition-transform group-open:rotate-90" aria-hidden />
      </summary>
      <div className="flex flex-col gap-6 border-t border-border px-4 py-4 text-body2">
        <ul className="flex flex-col gap-1 text-foreground">
          <li>• Dates as YYYY-MM-DD, e.g. 2027-01-31</li>
          <li>• Salaries in naira per month, digits only (no ₦ or commas needed). Leave the maximum empty for one fixed amount</li>
          <li>• Commas inside a cell are fine; Excel and Google Sheets handle them when they save the CSV</li>
          <li>• Dropdown cells must match a value in the lists below (capital letters and “Full-time” vs “Full time” don’t matter)</li>
        </ul>
        <dl className="flex flex-col divide-y divide-border">
          {SPECS.map((g) => (
            <div key={g.col} className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:gap-4">
              <dt className="shrink-0 sm:w-44">
                <code className="font-semibold text-foreground">{g.col}</code>
                <span className={cn("block text-caption", g.required ? "text-foreground" : "text-muted-foreground")}>
                  {g.required === true ? "Required" : g.required ? "Required unless remote" : "Optional"}
                  {g.kind === "select" && " · dropdown"}
                </span>
              </dt>
              <dd className="text-muted-foreground">{g.help}</dd>
            </div>
          ))}
        </dl>
        <section className="flex flex-col gap-4">
          <h3 className="text-body1 font-semibold text-foreground">Dropdown values</h3>
          {dropdowns.map((s) => (
            <div key={s.col} className="flex flex-col gap-1.5">
              <p className="text-body2 font-semibold text-foreground">
                <code>{s.col}</code>
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {optionsFor(s.col, empty, cats)!.map((o) => (
                  <li key={o.value} className="rounded-full border border-input px-2.5 py-0.5 text-caption text-foreground">
                    {o.value}
                    {s.col === "experience" && o.label !== o.value ? <span className="text-muted-foreground"> ({o.label})</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="flex flex-col gap-2">
            <p className="text-body2 font-semibold text-foreground">
              <code>subcategory</code> <span className="font-normal text-muted-foreground">(must belong to the category)</span>
            </p>
            <dl className="flex flex-col gap-2">
              {openCategories(cats)
                .filter((c) => c.subcategories.some((s) => !s.hidden))
                .map((c) => (
                  <div key={c.id} className="flex flex-col gap-1 sm:flex-row sm:gap-3">
                    <dt className="shrink-0 text-caption font-semibold text-foreground sm:w-44">{c.name}</dt>
                    <dd className="text-caption text-muted-foreground">
                      {c.subcategories
                        .filter((s) => !s.hidden)
                        .map((s) => s.name)
                        .join(", ")}
                    </dd>
                  </div>
                ))}
            </dl>
          </div>
        </section>
        <p className="text-muted-foreground">If you add neither apply_link nor apply_email, people apply by messaging in Jobs Region.</p>
      </div>
    </details>
  )
}

function DropZone({ onFile, disabled }: { onFile: (f: File) => void; disabled?: boolean }) {
  const id = useId()
  const [over, setOver] = useState(false)
  return (
    <label
      htmlFor={id}
      onDragOver={(e) => {
        e.preventDefault()
        if (!disabled) setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const f = e.dataTransfer.files?.[0]
        if (f && !disabled) onFile(f)
      }}
      className={cn(
        "flex flex-col items-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors",
        disabled ? "cursor-not-allowed border-border opacity-60" : over ? "cursor-pointer border-foreground bg-muted" : "cursor-pointer border-input hover:border-foreground",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-foreground",
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-foreground">
        <FileSpreadsheet className="size-6" aria-hidden />
      </span>
      <span className="heading-card text-foreground">Drop the CSV file here</span>
      <span className="text-body2 text-muted-foreground">
        or <span className="font-semibold text-foreground underline underline-offset-4">choose a file</span> · CSV, up to {MAX_ROWS} jobs
      </span>
      <input
        id={id}
        type="file"
        accept=".csv,text/csv"
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ""
          if (f) onFile(f)
        }}
      />
    </label>
  )
}

function ReviewRow({ r, onOpen }: { r: CheckedRow; onOpen: () => void }) {
  const v = r.values
  const list = problems(r)
  const where = v.work_arrangement ? [v.work_arrangement, v.work_arrangement === "Remote" ? "" : v.state].filter(Boolean).join(" · ") : v.state || "—"
  const closes = v.closes_on.trim() ? (toIso(v.closes_on) ? fmtDate(toIso(v.closes_on)!) : v.closes_on) : "Open until filled"
  const cell = (c: Column) => (r.errors[c] ? "text-destructive" : "")
  return (
    <TableRow onClick={onOpen} className="cursor-pointer">
      <TableCell className="text-muted-foreground">{r.line}</TableCell>
      <TableCell className="max-w-[320px]">
        <p className={cn("truncate font-semibold text-foreground", cell("title"))}>{v.title.trim() || "Untitled job"}</p>
        <p className={cn("truncate text-caption text-muted-foreground", (r.errors.category || r.errors.subcategory) && "text-destructive")}>
          {[v.category, v.subcategory, v.employment_type].filter((x) => x.trim()).join(" › ") || "—"}
        </p>
      </TableCell>
      <TableCell className={cn("whitespace-nowrap", (r.errors.state || r.errors.work_arrangement) && "text-destructive")}>{where}</TableCell>
      <TableCell className={cn("whitespace-nowrap", (r.errors.salary_min || r.errors.salary_max) && "text-destructive")}>{moneyLabel(v)}</TableCell>
      <TableCell className={cn("whitespace-nowrap", cell("closes_on"))}>{closes}</TableCell>
      <TableCell className="min-w-[220px]">
        {r.ok ? (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-body2 text-foreground">
            <Check className="size-4 text-success" aria-hidden /> Ready
          </span>
        ) : (
          <span className="flex flex-col text-body2 text-destructive">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <CircleAlert className="size-4 shrink-0" aria-hidden /> {list.length} {list.length === 1 ? "thing" : "things"} to fix
            </span>
            <span className="text-caption">{list[0]}</span>
          </span>
        )}
      </TableCell>
      <TableCell>
        <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
      </TableCell>
    </TableRow>
  )
}

/** One row as a form: the dropdown columns use the same dropdowns as Post a job, with the problem under each field. */
function RowEditor({ row, cats, onClose, onSave }: { row?: CheckedRow; cats: ReturnType<typeof useCategories>; onClose: () => void; onSave: (v: Values | undefined) => void }) {
  const [vals, setVals] = useState<Values | undefined>(row?.values)
  const [removing, setRemoving] = useState(false)
  if (!row || !vals) return null
  const live = checkRow(vals, row.line, cats)
  const n = Object.keys(live.errors).length
  const set = (col: Column, value: string) =>
    setVals((v) => {
      if (!v) return v
      const next = { ...v, [col]: value }
      // The subcategory belongs to the category: keep it only if it's still one of that category's.
      if (col === "category" && !optionsFor("subcategory", next, cats)?.some((o) => o.value === next.subcategory)) next.subcategory = ""
      return next
    })

  return (
    <>
      <Dialog
        open
        onClose={onClose}
        title={`Row ${row.line}`}
        width="w-[640px]"
        footer={
          <>
            <DialogTextButton onClick={() => setRemoving(true)}>Remove from upload</DialogTextButton>
            <Button size="lg" onClick={() => onSave(live.values)}>
              {n === 0 ? "Save" : "Save and keep fixing"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-5 px-6 py-5">
          <p className={cn("text-body2 font-semibold", n === 0 ? "text-success" : "text-destructive")}>{n === 0 ? "Ready to post" : `${n} ${n === 1 ? "thing" : "things"} to fix`}</p>
          {SPECS.map((s) => (
            <FieldRow key={s.col} col={s.col} vals={vals} error={live.errors[s.col]} cats={cats} set={set} />
          ))}
        </div>
      </Dialog>
      <ConfirmationDialog
        open={removing}
        onClose={() => setRemoving(false)}
        onConfirm={() => (setRemoving(false), onSave(undefined))}
        tone="destructive"
        title="Remove this row?"
        description="It won’t be posted. The file itself isn’t changed."
        confirmLabel="Remove"
      />
    </>
  )
}

function FieldRow({ col, vals, error, cats, set }: { col: Column; vals: Values; error?: string; cats: ReturnType<typeof useCategories>; set: (c: Column, v: string) => void }) {
  const id = useId()
  const spec = specOf(col)
  const value = vals[col]
  const remote = col === "state" && vals.work_arrangement.trim().toLowerCase() === "remote"
  const options = optionsFor(col, vals, cats)
  const optional = spec.required === false
  const inputCls = cn(error && "border-destructive focus-visible:ring-destructive")

  let control: ReactNode
  if (spec.kind === "select" && options) {
    const known = options.some((o) => o.value === value)
    control = (
      <SelectMenu
        variant="field"
        aria-label={spec.label}
        value={known ? value : value.trim() ? "\u0000" : ""}
        onChange={(x) => set(col, x)}
        placeholder={remote ? "Not needed for remote jobs" : col === "subcategory" && !options.length ? "Choose a category first" : "Choose"}
        disabled={remote || (col === "subcategory" && !options.length)}
        invalid={!!error}
        options={optional && options.length ? [{ value: "", label: "None" }, ...options] : options}
      />
    )
  } else if (spec.kind === "long")
    control = (
      <textarea
        id={id}
        rows={4}
        value={value}
        onChange={(e) => set(col, e.target.value)}
        className={cn("w-full resize-none rounded-md border border-input bg-card px-4 py-3 text-sm leading-6 text-foreground outline-none focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-foreground", inputCls)}
      />
    )
  else if (spec.kind === "date")
    control = <Input id={id} type="date" value={toIso(value) ?? ""} min="" onChange={(e) => set(col, e.target.value)} className={inputCls} />
  else control = <Input id={id} inputMode={spec.kind === "money" ? "numeric" : undefined} value={value} onChange={(e) => set(col, e.target.value)} className={inputCls} />

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={spec.kind === "select" ? undefined : id} className="text-body2 font-semibold text-foreground">
        {spec.label}
        {optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
      </label>
      {control}
      {error && <p className="text-caption text-destructive">{error}</p>}
    </div>
  )
}

export default BulkJobsPage
