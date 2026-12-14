import { useState, type ReactNode } from "react"
import { ArrowDownRight, ArrowUpRight, Minus } from "@/components/icons"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { change, type Bucket, type Pair, type Ranked } from "./data"

/** Two series colours, checked for colour-blind separation and contrast on white. Blue first, brand orange second. */
export const SERIES_A = "#2563eb"
export const SERIES_B = "var(--brand)"

const num = (n: number) => n.toLocaleString("en-NG")

/** "▲ 12.4% vs previous 30 days", green when it's good news, red when not. `lowerIsBetter` flips that. */
export function Change({ pair, against, lowerIsBetter }: { pair: Pair; against: string; lowerIsBetter?: boolean }) {
  const c = change(pair)
  if (c === null) return <p className="text-caption text-muted-foreground">No earlier data</p>
  const flat = Math.abs(c) < 0.5
  const good = lowerIsBetter ? c < 0 : c > 0
  const Icon = flat ? Minus : c > 0 ? ArrowUpRight : ArrowDownRight
  return (
    <p className="flex flex-wrap items-center gap-1 text-caption text-muted-foreground">
      <span className={cn("inline-flex items-center gap-0.5 font-semibold", flat ? "text-muted-foreground" : good ? "text-success" : "text-destructive")}>
        <Icon className="size-3.5" strokeWidth={2.5} aria-hidden />
        <span className="sr-only">{flat ? "No change" : c > 0 ? "Up" : "Down"}</span>
        {Math.abs(c).toFixed(1)}%
      </span>
      vs {against}
    </p>
  )
}

/** A headline figure, Airbnb Earnings style, with its change and an optional split line under it. */
export function Kpi({
  label,
  value,
  pair,
  against,
  note,
  lowerIsBetter,
}: {
  label: string
  value: string
  pair: Pair
  against: string
  note?: ReactNode
  lowerIsBetter?: boolean
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <p className="text-body2 text-muted-foreground">{label}</p>
      <p className="mt-1 text-h4 font-bold tracking-tight tabular-nums text-foreground">{value}</p>
      <div className="mt-1">
        <Change pair={pair} against={against} lowerIsBetter={lowerIsBetter} />
      </div>
      {note && <p className="mt-3 border-t border-border pt-3 text-caption text-muted-foreground">{note}</p>}
    </div>
  )
}

export function Legend({ items }: { items: { label: string; color: string; value?: string }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-2 text-body2 text-foreground">
          <span className="size-2.5 rounded-sm" style={{ backgroundColor: i.color }} />
          {i.label}
          {i.value && <span className="font-semibold tabular-nums">{i.value}</span>}
        </span>
      ))}
    </div>
  )
}

function niceMax(value: number) {
  if (value <= 5) return 5
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)))
  const r = value / magnitude
  return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * magnitude
}

/** A small "Show as table" toggle under a chart, so the numbers are never only in the picture. */
function TableToggle({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="mt-3">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="text-caption font-semibold text-foreground underline underline-offset-2">
        {open ? "Hide table" : "Show as table"}
      </button>
      {open && <div className="mt-3 max-h-72 overflow-y-auto">{children}</div>}
    </div>
  )
}

/** Stacked bars over time for two series, with a hover tooltip per bar. */
export function StackedBars({ data, aLabel, bLabel, unit }: { data: Bucket[]; aLabel: string; bLabel: string; unit: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = niceMax(Math.max(...data.map((d) => d.a + d.b), 1))
  const ticks = [max, (max * 3) / 4, max / 2, max / 4, 0]
  const step = Math.max(1, Math.ceil(data.length / 8))
  return (
    <div>
      <div className="flex gap-2">
        <div className="flex h-48 w-10 shrink-0 flex-col justify-between text-right text-[10px] leading-none text-muted-foreground">
          {ticks.map((t) => (
            <span key={t}>{t >= 1000 ? `${Math.round(t / 100) / 10}k` : Math.round(t)}</span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-48">
            <div className="absolute inset-0 flex flex-col justify-between">
              {ticks.map((t) => (
                <div key={t} className="h-px w-full bg-border" />
              ))}
            </div>
            <div className="relative flex h-full items-end gap-[3px]">
              {data.map((d, i) => (
                <div
                  key={d.label}
                  className="relative flex h-full flex-1 flex-col items-center justify-end"
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                >
                  {hover === i && (
                    <div className="pointer-events-none absolute -top-2 z-10 -translate-y-full whitespace-nowrap rounded-md bg-foreground px-2.5 py-1.5 shadow-lg">
                      <p className="text-[10px] text-background/70">{d.label}</p>
                      <p className="text-caption text-background">
                        {aLabel}: <span className="font-semibold">{num(d.a)}</span>
                      </p>
                      <p className="text-caption text-background">
                        {bLabel}: <span className="font-semibold">{num(d.b)}</span>
                      </p>
                    </div>
                  )}
                  <div
                    className="flex w-full max-w-10 flex-col gap-[2px] transition-opacity"
                    style={{ height: `${((d.a + d.b) / max) * 100}%`, opacity: hover === null || hover === i ? 1 : 0.45 }}
                  >
                    <div className="w-full rounded-t-[4px]" style={{ flexGrow: d.b, backgroundColor: SERIES_B }} />
                    <div className="w-full" style={{ flexGrow: d.a, backgroundColor: SERIES_A }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-1 flex gap-[3px]">
            {data.map((d, i) => (
              <div key={d.label} className="flex-1 whitespace-nowrap text-center text-[10px] text-muted-foreground">
                {i % step === 0 ? d.label : ""}
              </div>
            ))}
          </div>
        </div>
      </div>
      <TableToggle>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="first:pl-0">Period</TableHead>
              <TableHead className="text-right">{aLabel}</TableHead>
              <TableHead className="text-right">{bLabel}</TableHead>
              <TableHead className="text-right last:pr-0">All {unit}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((d) => (
              <TableRow key={d.label}>
                <TableCell className="first:pl-0">{d.label}</TableCell>
                <TableCell className="text-right tabular-nums">{num(d.a)}</TableCell>
                <TableCell className="text-right tabular-nums">{num(d.b)}</TableCell>
                <TableCell className="text-right tabular-nums text-foreground last:pr-0">{num(d.a + d.b)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableToggle>
    </div>
  )
}

/** A ranked list as horizontal bars: name, bar, value and change. */
export function RankedBars({ items, against, format = num }: { items: Ranked[]; against: string; format?: (n: number) => string }) {
  const max = Math.max(...items.map((i) => i.value), 1)
  return (
    <ul className="space-y-3">
      {items.map((item, i) => (
        <li key={item.name} title={`${item.name}: ${format(item.value)}`}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-body2 text-foreground">
              <span className="mr-2 inline-block w-4 tabular-nums text-muted-foreground">{i + 1}</span>
              {item.name}
            </span>
            <span className="text-body2 font-semibold tabular-nums text-foreground">{format(item.value)}</span>
          </div>
          <div className="mt-1.5 flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full" style={{ width: `${(item.value / max) * 100}%`, backgroundColor: SERIES_B }} />
            </div>
            <div className="w-36 shrink-0">
              <Change pair={{ now: item.value, before: item.before }} against={against} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Steps from visit to hire: each bar against the first step, with the share that made it from the step before. */
export function Funnel({ steps }: { steps: { step: string; value: number }[] }) {
  const first = steps[0]?.value || 1
  return (
    <ol className="space-y-4">
      {steps.map((s, i) => {
        const prev = steps[i - 1]?.value
        return (
          <li key={s.step} className="grid grid-cols-[minmax(0,200px)_minmax(0,1fr)_auto] items-center gap-4">
            <span className="text-body2 text-foreground">
              <span className="mr-2 tabular-nums text-muted-foreground">{i + 1}.</span>
              {s.step}
            </span>
            <div className="h-8 overflow-hidden rounded-md bg-muted">
              <div className="h-full rounded-md" style={{ width: `${Math.max((s.value / first) * 100, 1.5)}%`, backgroundColor: SERIES_A }} />
            </div>
            <span className="w-40 text-right">
              <span className="block text-body2 font-semibold tabular-nums text-foreground">{num(s.value)}</span>
              <span className="block text-caption text-muted-foreground">
                {prev ? `${((s.value / prev) * 100).toFixed(1)}% of step ${i}` : "Starting point"}
              </span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** A bar split in two, labelled on both ends, e.g. monthly vs yearly Pro sign-ups. */
export function SplitBar({ a, b, aLabel, bLabel }: { a: number; b: number; aLabel: string; bLabel: string }) {
  const total = a + b || 1
  return (
    <div>
      <div className="flex h-3 gap-[2px] overflow-hidden rounded-full">
        <div style={{ width: `${(a / total) * 100}%`, backgroundColor: SERIES_A }} />
        <div style={{ width: `${(b / total) * 100}%`, backgroundColor: SERIES_B }} />
      </div>
      <div className="mt-2 flex justify-between gap-3 text-caption text-muted-foreground">
        <span>
          {aLabel} <span className="font-semibold text-foreground">{Math.round((a / total) * 100)}%</span>
        </span>
        <span>
          {bLabel} <span className="font-semibold text-foreground">{Math.round((b / total) * 100)}%</span>
        </span>
      </div>
    </div>
  )
}
