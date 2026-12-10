import { useState, type ReactNode } from "react"

import { PageHeader } from "@/components/page-header"
import { PillTabs } from "@/components/pill-tabs"
import { naira } from "@/lib/mock-data"
import { usePricing, yearlyPrices } from "@/screens/subscriptions/pricing"
import { analyticsFor, PERIODS, type Period } from "./data"
import { Funnel, Kpi, Legend, RankedBars, SERIES_A, SERIES_B, SplitBar, StackedBars } from "./charts"

const num = (n: number) => n.toLocaleString("en-NG")
const pct = (part: number, whole: number) => `${whole ? Math.round((part / whole) * 100) : 0}%`

/** ₦1.2m / ₦845k for big money figures. */
function money(n: number) {
  if (n >= 1_000_000_000) return `₦${(n / 1_000_000_000).toFixed(2)}bn`
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1)}m`
  if (n >= 10_000) return `₦${Math.round(n / 1000)}k`
  return naira(n)
}

function Block({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-t border-border py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="heading-section">{title}</h2>
          {description && <p className="mt-1 text-body1 text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function AnalyticsPage() {
  const [period, setPeriod] = useState<Period>("30d")
  const d = analyticsFor(period)
  const against = PERIODS.find((p) => p.key === period)!.long
  const pricing = usePricing()
  const yearly = yearlyPrices(pricing)

  const pair = (a: { now: number; before: number }, b: { now: number; before: number }) => ({ now: a.now + b.now, before: a.before + b.before })
  const signups = pair(d.signupsWork, d.signupsHiring)
  const jobs = pair(d.jobsEveryday, d.jobsProfessional)
  const pro = pair(d.proMonthly, d.proYearly)
  const proRevenue = {
    now: d.proMonthly.now * pricing.monthly + d.proYearly.now * yearly.billed,
    before: d.proMonthly.before * pricing.monthly + d.proYearly.before * yearly.billed,
  }

  return (
    <div>
      <PageHeader
        title="Analytics"
        description="How Jobs Region is doing: who signs up, what gets posted, who gets hired and what it earns."
        actions={<PillTabs options={PERIODS.map((p) => ({ key: p.key, label: p.label }))} value={period} onChange={setPeriod} />}
      />

      <section>
        <h2 className="sr-only">Headline numbers</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi
            label="New sign-ups"
            value={num(signups.now)}
            pair={signups}
            against={against}
            note={`${num(d.signupsWork.now)} to find work · ${num(d.signupsHiring.now)} to hire`}
          />
          <Kpi label="Active users" value={num(d.activeUsers.now)} pair={d.activeUsers} against={against} note="Opened the app or site at least once" />
          <Kpi
            label="Jobs posted"
            value={num(jobs.now)}
            pair={jobs}
            against={against}
            note={`${num(d.jobsEveryday.now)} everyday · ${num(d.jobsProfessional.now)} professional`}
          />
          <Kpi label="Hires" value={num(d.hires.now)} pair={d.hires} against={against} note={`${pct(d.hiredFromRecommendations.now, d.hires.now)} came from recommendations`} />
          <Kpi label="Expressions of interest" value={num(d.interest.now)} pair={d.interest} against={against} note={`About ${Math.round(d.interest.now / Math.max(jobs.now, 1))} per job posted`} />
          <Kpi
            label="Time to first hire"
            value={`${d.daysToFirstHire.now} days`}
            pair={d.daysToFirstHire}
            against={against}
            lowerIsBetter
            note={`Was ${d.daysToFirstHire.before} days. Lower is better.`}
          />
          <Kpi
            label="Pro revenue"
            value={money(proRevenue.now)}
            pair={proRevenue}
            against={against}
            note={`${num(pro.now)} new Pro members at ${naira(pricing.monthly)}/month or ${naira(yearly.billed)}/year`}
          />
          <Kpi label="Promotions revenue" value={money(d.promotionsRevenue.now)} pair={d.promotionsRevenue} against={against} note="Boosts on jobs and profiles" />
        </div>
      </section>

      <div className="mt-10 grid grid-cols-1 gap-x-12 xl:grid-cols-2">
        <Block title="New sign-ups" description="People who joined to find work and people who joined to hire.">
          <div className="mb-4">
            <Legend
              items={[
                { label: "Find work", color: SERIES_A, value: num(d.signupsWork.now) },
                { label: "Hire", color: SERIES_B, value: num(d.signupsHiring.now) },
              ]}
            />
          </div>
          <StackedBars data={d.signupSeries} aLabel="Find work" bLabel="Hire" unit="sign-ups" />
        </Block>

        <Block title="Jobs posted" description="Everyday jobs (cleaning, driving, repairs) and professional roles.">
          <div className="mb-4">
            <Legend
              items={[
                { label: "Everyday", color: SERIES_A, value: num(d.jobsEveryday.now) },
                { label: "Professional", color: SERIES_B, value: num(d.jobsProfessional.now) },
              ]}
            />
          </div>
          <StackedBars data={d.jobSeries} aLabel="Everyday" bLabel="Professional" unit="jobs" />
        </Block>
      </div>

      <Block title="How people get hired" description="Jobs open to everyone take expressions of interest. The rest go to recommended job seekers first.">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Kpi
            label="Jobs opened to everyone"
            value={num(d.openToEveryone.now)}
            pair={d.openToEveryone}
            against={against}
            note={`${pct(d.openToEveryone.now, jobs.now)} of jobs posted`}
          />
          <Kpi
            label="Hired from recommendations"
            value={num(d.hiredFromRecommendations.now)}
            pair={d.hiredFromRecommendations}
            against={against}
            note={`${pct(d.hiredFromRecommendations.now, d.hires.now)} of all hires`}
          />
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-body2 text-muted-foreground">Where hires came from</p>
            <div className="mt-5">
              <SplitBar
                a={d.hires.now - d.hiredFromRecommendations.now}
                b={d.hiredFromRecommendations.now}
                aLabel="Expressed interest"
                bLabel="Recommended"
              />
            </div>
          </div>
        </div>
      </Block>

      <Block title="Pro and promotions" description={`Pro is ${naira(pricing.monthly)} a month, or ${naira(yearly.perMonth)} a month billed yearly.`}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Kpi label="New Pro, monthly" value={num(d.proMonthly.now)} pair={d.proMonthly} against={against} note={`${money(d.proMonthly.now * pricing.monthly)} revenue`} />
          <Kpi label="New Pro, yearly" value={num(d.proYearly.now)} pair={d.proYearly} against={against} note={`${money(d.proYearly.now * yearly.billed)} revenue`} />
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-body2 text-muted-foreground">Monthly or yearly</p>
            <div className="mt-5">
              <SplitBar a={d.proMonthly.now} b={d.proYearly.now} aLabel="Monthly" bLabel="Yearly" />
            </div>
          </div>
        </div>
      </Block>

      <div className="grid grid-cols-1 gap-x-12 xl:grid-cols-2">
        <Block title="Top categories" description="By jobs posted.">
          <RankedBars items={d.categories} against="before" />
        </Block>
        <Block title="Top states" description="By new sign-ups.">
          <RankedBars items={d.states} against="before" />
        </Block>
      </div>

      <Block title="From visit to hire" description="How many people make it through each step in this period.">
        <Funnel steps={d.funnel} />
      </Block>
    </div>
  )
}

export default AnalyticsPage
