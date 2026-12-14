import { Fragment, type ReactNode } from "react"
import { Bell, Check, Mail, MessageSquare, Smartphone } from "@/components/icons"

import { LogoMark } from "@/components/layout/logo-mark"
import { cn } from "@/lib/utils"
import { COMPANY_ADDRESS, VARIABLES, type AlsoSentAs, type EmailStatus, type EmailTemplate } from "@/lib/email-templates"

const STATUS_DOT: Record<EmailStatus, string> = { Active: "bg-success", Draft: "bg-muted-foreground" }

function StatusDot({ status }: { status: EmailStatus }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-foreground">
      <span className={cn("size-2 rounded-full", STATUS_DOT[status])} />
      {status}
    </span>
  )
}

const ALSO_ICON: Record<AlsoSentAs, typeof Bell> = { Push: Smartphone, "In-app": Bell, SMS: MessageSquare }

/** Email first, then the other channels the same message also goes out on, as small round icons with a tooltip. */
function ChannelList({ also = [] }: { also?: AlsoSentAs[] }) {
  const all: { label: string; Icon: typeof Bell }[] = [{ label: "Email", Icon: Mail }, ...also.map((a) => ({ label: a, Icon: ALSO_ICON[a] }))]
  return (
    <div className="flex items-center gap-1" aria-label={all.map((c) => c.label).join(", ")}>
      {all.map(({ label, Icon }) => (
        <span
          key={label}
          tabIndex={0}
          className="group/ch relative flex size-7 items-center justify-center rounded-full bg-muted-strong text-foreground outline-none focus-visible:ring-2 focus-visible:ring-foreground"
        >
          <Icon className="size-3.5" />
          <span
            role="tooltip"
            className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-caption font-medium text-white opacity-0 transition-opacity group-hover/ch:opacity-100 group-focus-visible/ch:opacity-100"
          >
            {label}
          </span>
        </span>
      ))}
    </div>
  )
}

/**
 * Turns template text into React: **bold**, and {{variables}} either filled with their sample value or shown as an
 * orange tag (so admins can see what changes per person).
 */
function RichText({ text, samples }: { text: string; samples: boolean }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\{\{\s*\w+\s*\}\})/g)
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={i} className="font-semibold">
              <RichText text={part.slice(2, -2)} samples={samples} />
            </strong>
          )
        }
        const v = part.match(/^\{\{\s*(\w+)\s*\}\}$/)
        if (v) {
          const known = VARIABLES[v[1]]
          if (samples && known) return <Fragment key={i}>{known.sample}</Fragment>
          return (
            <span
              key={i}
              className={cn(
                "rounded px-1 font-mono text-[0.85em]",
                known ? "bg-brand-cta-tint text-brand" : "bg-destructive/10 text-destructive",
              )}
              title={known ? known.label : "Unknown variable"}
            >
              {`{{${v[1]}}}`}
            </span>
          )
        }
        return <Fragment key={i}>{part}</Fragment>
      })}
    </>
  )
}

export type EmailContent = Pick<
  EmailTemplate,
  "subject" | "preheader" | "heading" | "body" | "highlight" | "rows" | "cards" | "button" | "reason" | "essential" | "fromName"
>

/** The email as people see it in their inbox: logo on grey, a white card, one orange button, and a small footer. */
function EmailRender({ email, samples, mobile }: { email: EmailContent; samples: boolean; mobile: boolean }) {
  const paragraphs = email.body.split(/\n\s*\n/).filter((p) => p.trim())
  const r = (t: string) => <RichText text={t} samples={samples} />
  const block = (children: ReactNode) => <div className={mobile ? "mt-5" : "mt-6"}>{children}</div>

  return (
    <div className={cn("mx-auto w-full", mobile ? "max-w-[375px] px-3 pb-6" : "max-w-[600px] px-0 pb-8")}>
      <div className={cn("flex justify-center", mobile ? "py-5" : "py-7")}>
        <LogoMark className={mobile ? "h-6" : "h-7"} />
      </div>
      <div className={cn("rounded-lg bg-white text-[#161c24]", mobile ? "px-5 py-7" : "px-10 py-10")}>
        <h1 className={cn("font-bold tracking-tight", mobile ? "text-[22px] leading-7" : "text-[26px] leading-8")}>
          {r(email.heading)}
        </h1>
        {paragraphs.map((p, i) => (
          <Fragment key={i}>
            <p className={cn("whitespace-pre-line text-[15px] leading-6 text-[#212b36]", i === 0 ? "mt-4" : "mt-3")}>
              {r(p)}
            </p>
            {i === 0 &&
              email.highlight &&
              block(
                <div className="rounded-lg bg-[#f4f4f5] py-4 text-center font-mono text-[30px] font-bold tracking-[0.2em] text-[#161c24]">
                  {r(email.highlight)}
                </div>,
              )}
          </Fragment>
        ))}

        {email.cards &&
          block(
            <div className="divide-y divide-[#e6e8eb] rounded-lg border border-[#e6e8eb]">
              {email.cards.map((c, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold leading-5">
                      {r(c.title)}
                    </p>
                    <p className="mt-0.5 text-[13px] leading-5 text-[#637381]">
                      {r(c.meta)}
                    </p>
                  </div>
                  {c.side && (
                    <p className="shrink-0 text-[14px] font-semibold">
                      {r(c.side)}
                    </p>
                  )}
                </div>
              ))}
            </div>,
          )}

        {email.rows &&
          block(
            <table className="w-full text-[14px]">
              <tbody className="divide-y divide-[#e6e8eb] border-y border-[#e6e8eb]">
                {email.rows.map(([label, value], i) => (
                  <tr key={i}>
                    <td className="py-2.5 pr-4 text-[#637381]">
                      {r(label)}
                    </td>
                    <td className="py-2.5 text-right font-semibold">
                      {r(value)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>,
          )}

        {email.button &&
          block(
            <span
              className={cn(
                "inline-flex h-12 items-center justify-center rounded-[10px] bg-[#c2410c] px-6 text-[15px] font-semibold text-white",
                mobile && "w-full",
              )}
            >
              {r(email.button.label)}
            </span>,
          )}

        <p className="mt-8 text-[15px] leading-6 text-[#212b36]">
          Thanks,
          <br />
          The Jobs Region team
        </p>
      </div>

      <div className="mt-6 space-y-2 px-4 text-center text-[12px] leading-[18px] text-[#637381]">
        <p>
          Need help? Reply to this email or visit <span className="underline">help.jobsregion.com</span>
        </p>
        {email.essential ? (
          <p>This is an account email, so we send it even if you turn off other emails.</p>
        ) : (
          <p>
            {email.reason && (
              <>
                {r(email.reason)}{" "}
              </>
            )}
            <span className="underline">Email settings</span> · <span className="underline">Unsubscribe</span>
          </p>
        )}
        <p>{COMPANY_ADDRESS}</p>
      </div>
    </div>
  )
}

function Toast({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div
      role="status"
      className="fixed bottom-8 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full bg-foreground px-5 py-3 text-body2 font-semibold text-white shadow-dropdown animate-[rise_.25s_cubic-bezier(.2,.8,.2,1)]"
    >
      <Check className="size-4" strokeWidth={2.5} />
      {message}
    </div>
  )
}

export { ChannelList, EmailRender, RichText, StatusDot, Toast }
