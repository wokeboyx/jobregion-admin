import { ExternalLink, GraduationCap, Award } from "lucide-react"

import type { CareerEntry, Qualification } from "@/lib/mock-data"
import { roleDates, type ProfessionalCv } from "./career"
import { SubSection } from "./detail-parts"

const hostOf = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "")

function SmallPills({ items }: { items: string[] }) {
  if (items.length === 0) return null
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {items.map((s) => (
        <span key={s} className="rounded-full border border-input px-2.5 py-0.5 text-caption text-foreground">
          {s}
        </span>
      ))}
    </div>
  )
}

/** Newest role first, on a thin timeline. The current role has a filled dot. */
export function CareerJourney({ items }: { items: CareerEntry[] }) {
  if (items.length === 0) return <p className="text-body1 text-muted-foreground">No roles added.</p>
  return (
    <ol className="relative">
      {items.map((e, i) => (
        <li key={`${e.role}-${e.company}-${e.from}`} className="relative pb-6 pl-7 last:pb-0">
          {i < items.length - 1 && <span aria-hidden className="absolute bottom-0 left-[5px] top-4 w-px bg-border" />}
          <span
            aria-hidden
            className={e.to ? "absolute left-0 top-1.5 size-[11px] rounded-full border-2 border-muted-foreground bg-card" : "absolute left-0 top-1.5 size-[11px] rounded-full bg-foreground"}
          />
          <p className="text-body1 font-semibold text-foreground">{e.role}</p>
          <p className="text-body2 text-foreground">{e.company}</p>
          <p className="text-body2 text-muted-foreground">{roleDates(e)}</p>
          <SmallPills items={e.skills} />
        </li>
      ))}
    </ol>
  )
}

export function Qualifications({ items }: { items: Qualification[] }) {
  if (items.length === 0) return <p className="text-body1 text-muted-foreground">No degrees or certificates added.</p>
  return (
    <div className="divide-y divide-border">
      {items.map((q) => {
        const Icon = q.kind === "academic" ? GraduationCap : Award
        return (
          <div key={`${q.title}-${q.institution}`} className="flex items-start gap-4 py-4 first:pt-0 last:pb-0">
            <Icon className="mt-0.5 size-6 shrink-0 text-foreground" strokeWidth={1.5} />
            <div className="min-w-0">
              <p className="text-body1 font-semibold text-foreground">{q.title}</p>
              <p className="text-body2 text-muted-foreground">
                {[q.kind === "academic" ? "Degree" : "Certificate", q.institution, q.year].filter(Boolean).join(" · ")}
              </p>
              {q.url && (
                <a href={q.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-body2 font-semibold text-foreground underline underline-offset-2">
                  View certificate <ExternalLink className="size-3.5" />
                </a>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function PortfolioLink({ url }: { url?: string }) {
  if (!url) return <span className="text-muted-foreground">No portfolio link</span>
  return (
    <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">
      {hostOf(url)} <ExternalLink className="size-3.5" />
    </a>
  )
}

/** Career journey, Qualifications and Portfolio, in the order the web app's professional profile shows them. */
export function CvSubSections({ cv }: { cv: ProfessionalCv }) {
  return (
    <>
      <SubSection title="Career journey">
        <CareerJourney items={cv.career} />
      </SubSection>
      <SubSection title="Qualifications">
        <Qualifications items={cv.qualifications} />
      </SubSection>
      <SubSection title="Portfolio">
        <p className="text-body1 text-foreground">
          <PortfolioLink url={cv.portfolioUrl} />
        </p>
      </SubSection>
    </>
  )
}
