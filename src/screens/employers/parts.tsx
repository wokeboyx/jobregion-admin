import type { ReactNode } from "react"
import { BadgeCheck, Building2, ShieldCheck } from "@/components/icons"

import { cn } from "@/lib/utils"
import type { EmployerPage, Management } from "@/lib/employers-data"

/**
 * The company's logo: an uploaded image, a plain coloured tile with its initials or short name (we don't copy
 * trademark logos into the prototype), or a dark tile with the first letters while there's no logo yet.
 */
const LOGO_SIZES = {
  sm: { box: "size-10 rounded-[10px]", short: "text-sm", long: "text-[11px]" },
  md: { box: "size-14 rounded-xl", short: "text-lg", long: "text-sm" },
  lg: { box: "size-24 rounded-2xl", short: "text-3xl", long: "text-2xl" },
}

function EmployerLogo({ page, size = "sm", className }: { page: Pick<EmployerPage, "name" | "logo">; size?: keyof typeof LOGO_SIZES; className?: string }) {
  const logo = page.logo
  const words = page.name.trim().split(/\s+/)
  const fallback = ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase()
  const text = logo?.kind === "tile" ? logo.text : fallback
  const s = LOGO_SIZES[size]
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden font-extrabold tracking-tight",
        s.box,
        text.length > 2 ? s.long : s.short,
        !logo && "bg-primary text-white",
        logo?.kind === "image" && "border border-border bg-card",
        className,
      )}
      style={logo?.kind === "tile" ? { backgroundColor: logo.bg, color: logo.fg } : undefined}
    >
      {logo?.kind === "image" ? <img src={logo.src} alt="" className="size-full object-cover" /> : text}
    </span>
  )
}

const BADGE: Record<Management, { label: string; className: string; icon: typeof ShieldCheck }> = {
  managed: { label: "Managed by Jobs Region", className: "bg-info/10 text-info", icon: ShieldCheck },
  employer: { label: "Employer", className: "bg-muted-strong text-foreground", icon: Building2 },
}

/** Who runs the page. Blue for pages the Jobs Region team runs, grey for pages the business runs itself. */
function ManagementBadge({ management, className }: { management: Management; className?: string }) {
  const b = BADGE[management]
  const Icon = b.icon
  return (
    <span className={cn("inline-flex h-6 w-fit items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold", b.className, className)}>
      <Icon className="size-3.5" strokeWidth={2.25} />
      {b.label}
    </span>
  )
}

/** The name with the verified tick, like the app's company header. */
function EmployerName({ page, className }: { page: Pick<EmployerPage, "name" | "verified">; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      {page.name}
      {page.verified && <BadgeCheck className="size-4 shrink-0 text-foreground" aria-label="Verified" />}
    </span>
  )
}

/** A label over a field, with an optional hint or error under it. */
function Labelled({
  label,
  htmlFor,
  hint,
  error,
  warning,
  children,
}: {
  label: string
  htmlFor?: string
  hint?: ReactNode
  error?: string
  warning?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-foreground">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-caption text-destructive">{error}</p>
      ) : warning ? (
        <p className="text-caption text-warning">{warning}</p>
      ) : (
        hint && <p className="text-caption text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}

/** jobsregion.com/ fixed on the left of the handle input. */
function HandleInput({ id, value, onChange, invalid }: { id?: string; value: string; onChange: (v: string) => void; invalid?: boolean }) {
  return (
    <div
      className={cn(
        "flex h-12 w-full items-center rounded-md border bg-card text-sm focus-within:border-transparent focus-within:ring-2",
        invalid ? "border-destructive focus-within:ring-destructive" : "border-input focus-within:ring-foreground",
      )}
    >
      <span className="select-none pl-4 text-muted-foreground">jobsregion.com/</span>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value.toLowerCase().replace(/\s/g, ""))}
        autoComplete="off"
        spellCheck={false}
        maxLength={30}
        className="h-full min-w-0 flex-1 bg-transparent pr-4 text-foreground outline-none"
      />
    </div>
  )
}

export { EmployerLogo, ManagementBadge, EmployerName, Labelled, HandleInput }
