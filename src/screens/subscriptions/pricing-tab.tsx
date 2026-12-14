import { useState } from "react"
import { Check, X } from "@/components/icons"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { naira } from "@/lib/mock-data"
import { DEFAULT_PRICING, setPricing, usePricing, yearlyPrices, type ProPricing } from "./pricing"

const FIELD =
  "h-12 w-full rounded-md border border-input bg-card px-4 text-body2 text-foreground placeholder:text-muted-foreground outline-none focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-foreground"

function FeatureList({ title, hint, items, onChange }: { title: string; hint: string; items: string[]; onChange: (next: string[]) => void }) {
  return (
    <div>
      <p className="heading-card">{title}</p>
      <p className="mt-0.5 text-body2 text-muted-foreground">{hint}</p>
      <div className="mt-4 space-y-2">
        {items.map((value, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <input
              value={value}
              aria-label={`${title}, feature ${i + 1}`}
              onChange={(e) => onChange(items.map((b, idx) => (idx === i ? e.target.value : b)))}
              placeholder={`Feature ${i + 1}`}
              className={FIELD}
            />
            <button
              type="button"
              aria-label="Remove feature"
              onClick={() => onChange(items.filter((_, idx) => idx !== i))}
              className="flex size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
            >
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => onChange([...items, ""])} className="mt-3 text-body2 font-semibold text-foreground underline underline-offset-2">
        Add a feature
      </button>
    </div>
  )
}

function NumberField({
  id,
  label,
  hint,
  value,
  onChange,
  prefix,
  suffix,
  max,
}: {
  id: string
  label: string
  hint: string
  value: number
  onChange: (n: number) => void
  prefix?: string
  suffix?: string
  max?: number
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-semibold text-foreground">
        {label}
      </label>
      <div className="relative">
        {prefix && <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-body2 text-muted-foreground">{prefix}</span>}
        <input
          id={id}
          inputMode="numeric"
          value={value ? value.toLocaleString("en-NG") : ""}
          onChange={(e) => {
            const n = Number(e.target.value.replace(/[^\d]/g, "")) || 0
            onChange(max !== undefined ? Math.min(max, n) : n)
          }}
          className={cn(FIELD, "tabular-nums", prefix && "pl-8", suffix && "pr-10")}
        />
        {suffix && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-body2 text-muted-foreground">{suffix}</span>}
      </div>
      <p className="text-caption text-muted-foreground">{hint}</p>
    </div>
  )
}

function PriceCard({ title, price, per, note, badge, selected }: { title: string; price: string; per: string; note: string; badge?: string; selected?: boolean }) {
  return (
    <div className={cn("relative rounded-xl bg-card p-5", selected ? "border-2 border-foreground" : "border border-border")}>
      {badge && <span className="absolute -top-3 right-4 rounded-full bg-brand px-2.5 py-0.5 text-caption font-semibold text-white">{badge}</span>}
      <p className="text-body2 font-semibold text-foreground">{title}</p>
      <p className="mt-2 whitespace-nowrap">
        <span className="text-h5 font-bold tracking-tight text-foreground">{price}</span>
        <span className="text-body2 text-muted-foreground"> / {per}</span>
      </p>
      <p className="mt-1 text-caption text-muted-foreground">{note}</p>
    </div>
  )
}

/** Set the Pro price, the yearly discount and the two feature lists, with the app's Pro screen as a live preview. */
export function PricingTab() {
  const saved = usePricing()
  const [draft, setDraft] = useState<ProPricing>(saved)
  const [justSaved, setJustSaved] = useState(false)
  const yearly = yearlyPrices(draft)
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved)
  const invalid = draft.monthly <= 0

  const patch = (p: Partial<ProPricing>) => {
    setDraft((d) => ({ ...d, ...p }))
    setJustSaved(false)
  }

  const clean = (list: string[]) => list.map((f) => f.trim()).filter(Boolean)

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_400px] xl:gap-20">
      <div className="min-w-0">
        <section className="pb-10">
          <h2 className="heading-section">Price</h2>
          <p className="mt-1 text-body1 text-muted-foreground">One Pro for both sides. People pick monthly or yearly when they upgrade.</p>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
            <NumberField id="pro-monthly" label="Monthly price" hint="Charged every month." prefix="₦" value={draft.monthly} onChange={(monthly) => patch({ monthly })} />
            <NumberField
              id="pro-discount"
              label="Yearly discount"
              hint="Taken off 12 months when they pay for a year."
              suffix="%"
              max={90}
              value={draft.yearlyDiscount}
              onChange={(yearlyDiscount) => patch({ yearlyDiscount })}
            />
          </div>
          <p className="mt-6 rounded-xl bg-muted px-5 py-4 text-body2 text-foreground">
            Yearly works out at <span className="font-semibold">{naira(yearly.perMonth)}/month</span>, billed{" "}
            <span className="font-semibold">{naira(yearly.billed)}</span> once a year. Members save {naira(yearly.saved)} a year.
          </p>
        </section>

        <section className="border-t border-border py-10">
          <h2 className="heading-section">What Pro includes</h2>
          <p className="mt-1 text-body1 text-muted-foreground">Shown on the Pro screen in the app. Job seekers see their list, employers see theirs.</p>
          <div className="mt-6 grid grid-cols-1 gap-10 xl:grid-cols-2">
            <FeatureList
              title="For job seekers"
              hint="People finding work."
              items={draft.seekerFeatures}
              onChange={(seekerFeatures) => patch({ seekerFeatures })}
            />
            <FeatureList
              title="For employers"
              hint="People and businesses hiring."
              items={draft.employerFeatures}
              onChange={(employerFeatures) => patch({ employerFeatures })}
            />
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-8">
          <Button
            size="lg"
            disabled={!dirty || invalid}
            onClick={() => {
              const next = { ...draft, seekerFeatures: clean(draft.seekerFeatures), employerFeatures: clean(draft.employerFeatures) }
              setPricing(next)
              setDraft(next)
              setJustSaved(true)
            }}
          >
            Save changes
          </Button>
          <Button variant="ghost" size="lg" disabled={!dirty} onClick={() => setDraft(saved)}>
            Discard
          </Button>
          <button
            type="button"
            onClick={() => patch(DEFAULT_PRICING)}
            className="ml-auto text-body2 font-semibold text-foreground underline underline-offset-2"
          >
            Reset to defaults
          </button>
          {justSaved && !dirty && (
            <p role="status" className="flex w-full items-center gap-2 text-body2 text-success">
              <Check className="size-4" strokeWidth={2.5} /> Saved. New prices show in the app straight away. Current members keep their price until they renew.
            </p>
          )}
          {invalid && <p className="w-full text-body2 text-destructive">Enter a monthly price above ₦0.</p>}
        </div>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <p className="mb-3 text-body2 font-semibold text-muted-foreground">Preview in the app</p>
        <div className="rounded-3xl bg-card p-6 shadow-[0_6px_16px_rgb(0_0_0/0.12)]">
          <p className="heading-card">Jobs Region Pro</p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <PriceCard title="Monthly" price={naira(draft.monthly)} per="month" note="Billed monthly" />
            <PriceCard
              title="Yearly"
              price={naira(yearly.perMonth)}
              per="month"
              note={`${naira(yearly.billed)} billed yearly`}
              badge={draft.yearlyDiscount > 0 ? `Save ${draft.yearlyDiscount}%` : undefined}
              selected
            />
          </div>
          {[
            { title: "For job seekers", items: clean(draft.seekerFeatures) },
            { title: "For employers", items: clean(draft.employerFeatures) },
          ].map((g) => (
            <div key={g.title} className="mt-6 border-t border-border pt-5">
              <p className="text-body2 font-semibold text-foreground">{g.title}</p>
              {g.items.length === 0 ? (
                <p className="mt-2 text-body2 text-muted-foreground">No features yet.</p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {g.items.map((f, i) => (
                    <li key={`${f}-${i}`} className="flex items-start gap-3 text-body2 text-foreground">
                      <Check className="mt-0.5 size-4 shrink-0" strokeWidth={2.5} />
                      {f}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </aside>
    </div>
  )
}
