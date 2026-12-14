import { useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Crown } from "@/components/icons"

import { Button } from "@/components/ui/button"
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table"
import { Avatar } from "@/components/ui/avatar"
import { PageHeader } from "@/components/page-header"
import { PillTabs } from "@/components/pill-tabs"
import { FilterBar } from "@/components/filter-bar"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import { Pagination } from "@/components/pagination"
import { BulkAction, BulkBar, Checkbox, SelectHead, SortHead } from "@/components/data-table"
import { EmptyState, ErrorState } from "@/components/page-state"
import { cn } from "@/lib/utils"
import { useTable } from "@/lib/use-table"
import { usePreviewState } from "@/lib/preview-state"
import { naira, subscriptionPlans as initialPlans } from "@/lib/mock-data"
import { members, type Member } from "./members"
import { PricingTab } from "./pricing-tab"
import { usePricing, yearlyPrices } from "./pricing"

const TABS = [
  { key: "pricing", label: "Price and features" },
  { key: "subscribers", label: "Members" },
] as const

type TabKey = (typeof TABS)[number]["key"]

/** Airbnb Earnings style number: small grey label, big bold figure. */
function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <p className="text-body2 text-muted-foreground">{label}</p>
      <p className="mt-1 text-h3 font-bold leading-10 tracking-tight text-foreground">{value}</p>
      {note && <p className="mt-0.5 text-body2 text-muted-foreground">{note}</p>}
    </div>
  )
}

const ROLE_OPTIONS = ["Worker", "Employer"]
const BILLING_FILTER = ["Monthly", "Yearly"]

type MemberStatus = "all" | "active" | "cancelled"

function shortDate(iso: string) {
  if (!iso) return "—"
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
}

function SubscribersTab() {
  const navigate = useNavigate()
  const [list, setList] = useState<Member[]>(members)
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState("All roles")
  const [planFilter, setPlanFilter] = useState("All plans")
  const [billingFilter, setBillingFilter] = useState("All billing")
  const pricing = usePricing()
  const yearly = yearlyPrices(pricing)
  /** What a member pays each time they're billed, and what that comes to per month. */
  const priceOf = (m: Member) => {
    if (m.planId !== "PLAN-01") {
      const amount = Number(initialPlans.find((p) => p.id === m.planId)?.price.replace(/[^\d.]/g, "")) || 0
      return { charge: amount, perMonth: amount }
    }
    return m.interval === "Yearly" ? { charge: yearly.billed, perMonth: yearly.perMonth } : { charge: pricing.monthly, perMonth: pricing.monthly }
  }
  const [status, setStatus] = useState<MemberStatus>("all")
  const [confirmCancel, setConfirmCancel] = useState<string[] | null>(null)

  const planOptions = useMemo(() => initialPlans.map((p) => p.name), [])

  // A few hundred rows, cheap enough to work out on every render (and it follows price changes).
  const metrics = (() => {
    const active = list.filter((m) => m.active)
    const monthly = active.reduce((sum, m) => sum + priceOf(m).perMonth, 0)
    return {
      total: list.length,
      active: active.length,
      monthly: Math.round(monthly),
      yearly: active.filter((m) => m.interval === "Yearly").length,
      workers: active.filter((m) => m.roles.includes("Worker")).length,
      employers: active.filter((m) => m.roles.includes("Employer")).length,
    }
  })()

  const scoped = useMemo(() => {
    const query = search.trim().toLowerCase()
    return list.filter((m) => {
      const plan = initialPlans.find((p) => p.id === m.planId)
      if (roleFilter !== "All roles" && !m.roles.includes(roleFilter as "Worker" | "Employer")) return false
      if (planFilter !== "All plans" && plan?.name !== planFilter) return false
      if (billingFilter !== "All billing" && m.interval !== billingFilter) return false
      if (query && !`${m.name} ${m.email}`.toLowerCase().includes(query)) return false
      return true
    })
  }, [list, search, roleFilter, planFilter, billingFilter])

  const { state: previewState, setState: setPreviewState } = usePreviewState()
  const rows = useMemo(() => {
    if (previewState === "no-results") return []
    if (status === "all") return scoped
    return scoped.filter((m) => (status === "active" ? m.active : !m.active))
  }, [scoped, status, previewState])

  const t = useTable(rows, {
    getId: (m: Member) => m.id,
    sorters: { name: (m) => m.name, start: (m) => m.startDate, next: (m) => m.nextBillingDate || "9999" },
    initialSort: { key: "start", dir: "desc" },
    pageSize: 25,
  })

  if (previewState === "error") {
    return <ErrorState onRetry={() => setPreviewState("default")} />
  }

  if (previewState === "empty") {
    return (
      <EmptyState
        icon={Crown}
        title="No Pro members yet"
        description="When someone starts Pro in the app, they’ll show up here."
      />
    )
  }

  const activeCount = scoped.filter((m) => m.active).length
  const tabs = [
    { key: "all" as const, label: "All", count: scoped.length },
    { key: "active" as const, label: "Active", count: activeCount },
    { key: "cancelled" as const, label: "Cancelled", count: scoped.length - activeCount },
  ]
  const filtered =
    search.trim() !== "" || roleFilter !== "All roles" || planFilter !== "All plans" || billingFilter !== "All billing" || status !== "all"
  const cancel = (ids: string[]) => {
    setList((ms) => ms.map((m) => (ids.includes(m.id) ? { ...m, active: false, nextBillingDate: "" } : m)))
    t.selection.clear()
  }

  return (
    <div>
      <div className="mb-10 border-b border-border pb-10">
        <div className="grid grid-cols-2 gap-x-8 gap-y-6 lg:grid-cols-4">
          <Stat label="Active members" value={metrics.active.toLocaleString()} note={`${metrics.total.toLocaleString()} all time`} />
          <Stat label="Monthly revenue" value={`₦${metrics.monthly.toLocaleString("en-NG")}`} note="From active members" />
          <Stat
            label="Paying yearly"
            value={metrics.yearly.toLocaleString()}
            note={`${metrics.active ? Math.round((metrics.yearly / metrics.active) * 100) : 0}% of active members`}
          />
          <Stat label="Job seekers · employers" value={`${metrics.workers.toLocaleString()} · ${metrics.employers.toLocaleString()}`} note="Active" />
        </div>
      </div>

      <div className="mb-6 flex flex-col items-stretch gap-6">
        <PillTabs options={tabs} value={status} onChange={setStatus} />
        <FilterBar
          searchPlaceholder="Search by name or email"
          searchValue={search}
          onSearchChange={setSearch}
          filters={[
            { label: "All roles", options: ROLE_OPTIONS, value: roleFilter, onChange: setRoleFilter },
            { label: "All plans", options: planOptions, value: planFilter, onChange: setPlanFilter },
            { label: "All billing", options: BILLING_FILTER, value: billingFilter, onChange: setBillingFilter },
          ]}
        />
      </div>

      <div className="mb-2 flex items-center gap-3 text-body2 text-muted-foreground">
        <span>
          <span className="font-semibold text-foreground">{t.total.toLocaleString()}</span> {t.total === 1 ? "member" : "members"}
        </span>
        {filtered && (
          <button
            type="button"
            onClick={() => {
              setSearch("")
              setRoleFilter("All roles")
              setPlanFilter("All plans")
              setBillingFilter("All billing")
              setStatus("all")
            }}
            className="font-semibold text-foreground underline underline-offset-2"
          >
            Clear filters
          </button>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="border-t border-border py-16 text-center">
          <p className="heading-card">No members match these filters</p>
          <p className="mt-1 text-body2 text-muted-foreground">Try a different search or clear the filters.</p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <SelectHead all={t.selection.allOnPage} some={t.selection.someOnPage} onToggle={t.selection.togglePage} />
              <SortHead label="Member" sortKey="name" sort={t.sort} onSort={t.toggleSort} />
              <TableHead>Role</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead>Status</TableHead>
              <SortHead label="Started" sortKey="start" sort={t.sort} onSort={t.toggleSort} />
              <SortHead label="Next billing" sortKey="next" sort={t.sort} onSort={t.toggleSort} />
              <TableHead className="w-40" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {t.pagedRows.map((m) => {
              const plan = initialPlans.find((p) => p.id === m.planId)
              return (
                <TableRow
                  key={m.id}
                  onClick={m.userId ? () => navigate(`/users/${m.userId}`) : undefined}
                  className={cn(m.userId && "cursor-pointer")}
                >
                  <TableCell>
                    <Checkbox checked={t.selection.isSelected(m.id)} onChange={() => t.selection.toggle(m.id)} label={`Select ${m.name}`} />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar name={m.name} className="size-10 text-body2" />
                      <div className="min-w-0">
                        {m.userId ? (
                          <Link
                            to={`/users/${m.userId}`}
                            onClick={(e) => e.stopPropagation()}
                            className="whitespace-nowrap font-semibold text-foreground hover:underline"
                          >
                            {m.name}
                          </Link>
                        ) : (
                          <p className="whitespace-nowrap font-semibold text-foreground">{m.name}</p>
                        )}
                        <p className="max-w-[240px] truncate text-caption text-muted-foreground" title={m.email}>
                          {m.email}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{m.roles.join(" · ")}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    <span className="text-foreground">{plan?.name ?? "Removed plan"}</span>
                    <span className="block text-caption">
                      <span className="font-semibold text-foreground">{m.interval}</span> · {naira(priceOf(m).charge)} / {m.interval === "Monthly" ? "month" : "year"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-2 whitespace-nowrap text-foreground">
                      <span className={cn("size-2 rounded-full", m.active ? "bg-success" : "bg-muted-foreground/50")} />
                      {m.active ? "Active" : "Cancelled"}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums">{shortDate(m.startDate)}</TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums">{shortDate(m.nextBillingDate)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant={m.active ? "destructive" : "outline"}
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        if (m.active) setConfirmCancel([m.id])
                        else
                          setList((ms) =>
                            ms.map((x) => (x.id === m.id ? { ...x, active: true, nextBillingDate: "2026-08-07" } : x)),
                          )
                      }}
                    >
                      {m.active ? "Cancel" : "Reactivate"}
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}

      <Pagination
        page={t.page}
        totalPages={t.totalPages}
        onPageChange={t.setPage}
        total={t.total}
        pageSize={t.pageSize}
        onPageSizeChange={t.setPageSize}
        noun="members"
      />

      <BulkBar count={t.selection.count} total={t.total} onSelectAll={t.selection.selectAll} onClear={t.selection.clear}>
        <BulkAction tone="danger" onClick={() => setConfirmCancel(t.selection.rows.filter((m) => m.active).map((m) => m.id))}>
          Cancel membership
        </BulkAction>
      </BulkBar>

      <ConfirmationDialog
        open={confirmCancel !== null}
        onClose={() => setConfirmCancel(null)}
        tone="destructive"
        title={
          confirmCancel?.length === 0
            ? "These memberships are already cancelled"
            : `Cancel ${confirmCancel?.length === 1 ? "this membership" : `${confirmCancel?.length ?? 0} memberships`}?`
        }
        description={
          confirmCancel?.length === 0
            ? "None of the selected members have an active membership."
            : "They won't be charged again and Pro perks stop at the end of the period they've paid for. We'll email them."
        }
        confirmLabel={confirmCancel?.length === 0 ? "OK" : "Cancel membership"}
        cancelLabel="Keep"
        onConfirm={() => {
          if (confirmCancel?.length) cancel(confirmCancel)
        }}
      />
    </div>
  )
}

function SubscriptionsPage() {
  const [tab, setTab] = useState<TabKey>("pricing")

  return (
    <div>
      <PageHeader
        title="Pro membership"
        description="Jobs Region Pro for job seekers and employers. Set the monthly price, the yearly discount and what Pro includes on each side."
      />
      <PillTabs options={TABS} value={tab} onChange={setTab} className="mb-10" />

      {tab === "pricing" && <PricingTab />}
      {tab === "subscribers" && <SubscribersTab />}
    </div>
  )
}

export default SubscriptionsPage
