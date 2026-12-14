import { useEffect, useRef, useState, type ReactNode } from "react"
import { Link, useParams } from "react-router-dom"
import { ChevronLeft, ChevronRight, Monitor, Send, Smartphone } from "@/components/icons"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PageHeader } from "@/components/page-header"
import { cn } from "@/lib/utils"
import { admins, currentAdminId } from "@/lib/mock-data"
import {
  EMAIL_GROUPS,
  VARIABLES,
  emailTemplates,
  fillSample,
  formatEdited,
  templateVariables,
  updateTemplate,
  type EmailStatus,
} from "@/lib/email-templates"
import { ChannelList, EmailRender, StatusDot, Toast } from "./parts"

const me = admins.find((a) => a.id === currentAdminId)!

const SENDER: Record<string, string> = {
  "Jobs Region": "hello@jobsregion.com",
  "Jobs Region Security": "security@jobsregion.com",
  "Jobs Region Payments": "payments@jobsregion.com",
  "Jobs Region Trust & Safety": "safety@jobsregion.com",
}

const inputClass =
  "w-full rounded-md border border-input bg-card text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-foreground"

function Field({ label, hint, htmlFor, children }: { label: string; hint?: string; htmlFor: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="text-sm font-semibold text-foreground">
        {label}
      </label>
      {hint && <p className="mt-0.5 text-caption text-muted-foreground">{hint}</p>}
      <div className="mt-2">{children}</div>
    </div>
  )
}

function FactRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-6 py-3 text-body2">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="text-right text-foreground">{children}</span>
    </div>
  )
}

function Segmented<K extends string>({
  value,
  onChange,
  options,
}: {
  value: K
  onChange: (k: K) => void
  options: { key: K; label: string; icon: typeof Monitor }[]
}) {
  return (
    <div role="radiogroup" className="inline-flex rounded-full border border-input p-1">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          role="radio"
          aria-checked={value === o.key}
          onClick={() => onChange(o.key)}
          className={cn(
            "flex h-8 items-center gap-1.5 rounded-full px-3.5 text-body2 font-medium transition-colors",
            value === o.key ? "bg-foreground text-white" : "text-foreground hover:bg-muted",
          )}
        >
          <o.icon className="size-4" strokeWidth={1.75} />
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn("relative h-8 w-12 shrink-0 rounded-full transition-colors", on ? "bg-foreground" : "bg-input")}
    >
      <span className={cn("absolute top-1 size-6 rounded-full bg-white shadow transition-all", on ? "left-5" : "left-1")} />
    </button>
  )
}

function EmailTemplatePage() {
  const { id } = useParams()
  const index = emailTemplates.findIndex((t) => t.id === id)
  const template = emailTemplates[index]
  if (!template) {
    return (
      <PageHeader
        title="Email not found"
        description="This template may have been renamed."
        back={{ to: "/email-templates", label: "Back to email templates" }}
      />
    )
  }
  // Keyed so the fields reset when moving to the next or previous email.
  return <Editor key={template.id} index={index} />
}

function Editor({ index }: { index: number }) {
  const template = emailTemplates[index]
  const [subject, setSubject] = useState(template.subject)
  const [preheader, setPreheader] = useState(template.preheader)
  const [heading, setHeading] = useState(template.heading)
  const [body, setBody] = useState(template.body)
  const [buttonLabel, setButtonLabel] = useState(template.button?.label ?? "")
  const [status, setStatus] = useState<EmailStatus>(template.status)
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop")
  const [samples, setSamples] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const say = (message: string) => {
    setToast(message)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(null), 2600)
  }

  const button = template.button ? { ...template.button, label: buttonLabel } : undefined
  const email = { ...template, subject, preheader, heading, body, button }
  const dirty =
    subject !== template.subject ||
    preheader !== template.preheader ||
    heading !== template.heading ||
    body !== template.body ||
    (template.button !== undefined && buttonLabel !== template.button.label)
  const vars = templateVariables(email)
  const unknown = vars.filter((v) => !VARIABLES[v])
  const group = EMAIL_GROUPS.find((g) => g.key === template.group)!
  const prev = emailTemplates[index - 1]
  const next = emailTemplates[index + 1]

  const save = () => {
    const today = new Date().toISOString().slice(0, 10)
    updateTemplate(template.id, { subject, preheader, heading, body, button, lastEdited: today, editedBy: me.name })
    say("Changes saved")
  }

  const reset = () => {
    setSubject(template.subject)
    setPreheader(template.preheader)
    setHeading(template.heading)
    setBody(template.body)
    setButtonLabel(template.button?.label ?? "")
  }

  const toggleStatus = (on: boolean) => {
    const next: EmailStatus = on ? "Active" : "Draft"
    setStatus(next)
    updateTemplate(template.id, { status: next })
    say(on ? "Turned on. This email now goes out." : "Turned off. It's a draft now and won't go out.")
  }

  const copy = (name: string) => {
    void navigator.clipboard?.writeText(`{{${name}}}`).catch(() => {})
    say(`Copied {{${name}}}`)
  }

  return (
    <div>
      <PageHeader
        title={template.name}
        description={
          <>
            Email {index + 1} of {emailTemplates.length} · {group.title}
          </>
        }
        back={{ to: "/email-templates", label: "Back to email templates" }}
        actions={
          <>
            <Button variant="outline" onClick={() => say(`Test sent to ${me.email}`)}>
              <Send />
              Send test email
            </Button>
            <Button onClick={save} disabled={!dirty}>
              Save changes
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-10 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* Preview */}
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Segmented
              value={device}
              onChange={setDevice}
              options={[
                { key: "desktop", label: "Desktop", icon: Monitor },
                { key: "mobile", label: "Mobile", icon: Smartphone },
              ]}
            />
            <div className="flex items-center gap-3">
              <span className="text-body2 text-foreground">Fill in sample details</span>
              <Switch on={samples} onChange={setSamples} label="Fill in sample details" />
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border">
            <div className="space-y-1 border-b border-border px-5 py-4 text-body2">
              <p className="text-muted-foreground">
                From <span className="font-semibold text-foreground">{template.fromName}</span> &lt;{SENDER[template.fromName]}&gt;
              </p>
              <p className="text-muted-foreground">
                To <span className="text-foreground">desmond@example.com</span>
              </p>
              <p className="truncate text-muted-foreground">
                Subject <span className="font-semibold text-foreground">{samples ? fillSample(subject) : subject}</span>
                <span className="text-muted-foreground"> – {samples ? fillSample(preheader) : preheader}</span>
              </p>
            </div>
            <div className={cn("bg-[#f4f4f5] transition-[padding]", device === "mobile" ? "px-4 py-8" : "px-6")}>
              {device === "mobile" ? (
                <div className="mx-auto w-[399px] max-w-full rounded-[44px] bg-[#161c24] p-3">
                  <div className="h-[720px] overflow-y-auto rounded-[34px] bg-[#f4f4f5] scrollbar-none">
                    <div className="sticky top-0 z-10 flex justify-center bg-[#f4f4f5] pt-2.5">
                      <div className="h-6 w-24 rounded-full bg-black" />
                    </div>
                    <EmailRender email={email} samples={samples} mobile />
                  </div>
                </div>
              ) : (
                <EmailRender email={email} samples={samples} mobile={false} />
              )}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-4 text-body2">
            {prev ? (
              <Link to={`/email-templates/${prev.id}`} className="flex min-w-0 items-center gap-1.5 font-semibold text-foreground hover:underline">
                <ChevronLeft className="size-4 shrink-0" />
                <span className="truncate">
                  <span className="font-normal text-muted-foreground">Before: </span>
                  {prev.name}
                </span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link to={`/email-templates/${next.id}`} className="flex min-w-0 items-center gap-1.5 font-semibold text-foreground hover:underline">
                <span className="truncate">
                  <span className="font-normal text-muted-foreground">Next: </span>
                  {next.name}
                </span>
                <ChevronRight className="size-4 shrink-0" />
              </Link>
            )}
          </div>
        </div>

        {/* Side panel */}
        <aside className="space-y-6">
          <div className="rounded-xl border border-border p-6 shadow-card">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="heading-card">
                  <StatusDot status={status} />
                </p>
                <p className="mt-1 text-body2 text-muted-foreground">
                  {status === "Active" ? "Goes out on its own when this happens." : "Not going out. Turn it on when the copy is ready."}
                </p>
              </div>
              <Switch on={status === "Active"} onChange={toggleStatus} label="Send this email" />
            </div>
            <div className="mt-4 divide-y divide-border border-t border-border">
              <FactRow label="When it's sent">{template.trigger}</FactRow>
              <FactRow label="Who gets it">{template.audience}</FactRow>
              <FactRow label="Type">{template.essential ? "Account email, always sent" : "Can be turned off"}</FactRow>
              <FactRow label="Channels">
                <span className="inline-flex">
                  <ChannelList also={template.alsoSentAs} />
                </span>
              </FactRow>
              <FactRow label="Last edited">
                {formatEdited(template.lastEdited)}
                <span className="block text-caption text-muted-foreground">by {template.editedBy}</span>
              </FactRow>
            </div>
          </div>

          <div className="rounded-xl border border-border p-6">
            <div className="flex items-baseline justify-between">
              <h2 className="heading-card">Edit</h2>
              {dirty && (
                <button type="button" onClick={reset} className="text-body2 font-semibold text-foreground underline underline-offset-2">
                  Undo changes
                </button>
              )}
            </div>
            <p className="mt-1 text-body2 text-muted-foreground">The preview updates as you type.</p>
            <div className="mt-5 space-y-5">
              <Field label="Subject" htmlFor="et-subject">
                <Input id="et-subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="h-11" />
              </Field>
              <Field label="Preview text" hint="Shows after the subject in most inboxes." htmlFor="et-pre">
                <Input id="et-pre" value={preheader} onChange={(e) => setPreheader(e.target.value)} className="h-11" />
              </Field>
              <Field label="Heading" htmlFor="et-heading">
                <Input id="et-heading" value={heading} onChange={(e) => setHeading(e.target.value)} className="h-11" />
              </Field>
              <Field label="Message" hint="Leave a blank line for a new paragraph. **Text** is bold." htmlFor="et-body">
                <textarea
                  id="et-body"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={10}
                  className={cn(inputClass, "resize-y p-3.5 leading-6")}
                />
              </Field>
              {template.button && (
                <Field label="Button" hint={`Opens ${template.button.url}`} htmlFor="et-button">
                  <Input id="et-button" value={buttonLabel} onChange={(e) => setButtonLabel(e.target.value)} className="h-11" />
                </Field>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-border p-6">
            <h2 className="heading-card">Details that change per person</h2>
            <p className="mt-1 text-body2 text-muted-foreground">Tap one to copy it, then paste it into the text above.</p>
            {unknown.length > 0 && (
              <p className="mt-3 rounded-md bg-destructive/10 px-3 py-2 text-body2 text-destructive">
                We don't know {unknown.map((u) => `{{${u}}}`).join(", ")}. Check the spelling.
              </p>
            )}
            <ul className="mt-4 divide-y divide-border border-t border-border">
              {vars
                .filter((v) => VARIABLES[v])
                .map((v) => (
                  <li key={v}>
                    <button
                      type="button"
                      onClick={() => copy(v)}
                      className="-mx-2 flex w-[calc(100%+1rem)] flex-col items-start gap-1 rounded-md px-2 py-2.5 text-left transition-colors hover:bg-muted"
                    >
                      <span className="shrink-0 rounded bg-brand-cta-tint px-1.5 py-0.5 font-mono text-caption text-brand">{`{{${v}}}`}</span>
                      <span className="w-full min-w-0 text-body2">
                        <span className="block text-foreground">{VARIABLES[v].label}</span>
                        <span className="block truncate text-caption text-muted-foreground">e.g. {VARIABLES[v].sample}</span>
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        </aside>
      </div>

      <Toast message={toast} />
    </div>
  )
}

export default EmailTemplatePage
