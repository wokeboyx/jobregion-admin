import { useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Building2, ChevronRight, Hand } from "@/components/icons"

import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/page-header"
import { PillTabs } from "@/components/pill-tabs"
import { FilterBar } from "@/components/filter-bar"
import { RowMenu } from "@/components/row-menu"
import { EmptyState, ErrorState } from "@/components/page-state"
import { Pagination } from "@/components/pagination"
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table"
import { SortHead } from "@/components/data-table"
import { useTable } from "@/lib/use-table"
import { usePreviewState } from "@/lib/preview-state"
import { timeAgo } from "@/lib/mock-data"
import { INDUSTRIES, isHandoffPending, openJobCount, pendingClaims, pendingInvites, type EmployerPage } from "@/lib/employers-data"
import { EmployerLogo, EmployerName, ManagementBadge } from "./parts"
import { useEmployers } from "./store"

type TabKey = "all" | "managed" | "employer" | "handoff"

const ALL_INDUSTRIES = "Industry"

const MATCH: Record<TabKey, (e: EmployerPage) => boolean> = {
  all: () => true,
  managed: (e) => e.management === "managed",
  employer: (e) => e.management === "employer",
  handoff: isHandoffPending,
}

/** Under the badge: what's happening with the hand-off, if anything. */
function HandoffNote({ page }: { page: EmployerPage }) {
  if (page.management !== "managed") return null
  const invite = pendingInvites(page)[0]
  const claims = pendingClaims(page).length
  if (invite) return <p className="mt-1 text-caption text-warning">Invite sent to {invite.email}</p>
  if (claims) return <p className="mt-1 text-caption font-semibold text-brand">{claims === 1 ? "1 claim request" : `${claims} claim requests`}</p>
  return null
}

function EmployersPage() {
  const navigate = useNavigate()
  const employers = useEmployers()
  const [tab, setTab] = useState<TabKey>("all")
  const [search, setSearch] = useState("")
  const [industry, setIndustry] = useState(ALL_INDUSTRIES)
  const { state: previewState, setState: setPreviewState } = usePreviewState()

  const searched = useMemo(() => {
    const q = search.trim().toLowerCase()
    return employers.filter(
      (e) =>
        (industry === ALL_INDUSTRIES || e.industry === industry) &&
        (!q || `${e.name} ${e.handle} ${e.headquarters} ${e.industry}`.toLowerCase().includes(q)),
    )
  }, [employers, search, industry])

  const rows = useMemo(() => (previewState === "no-results" ? [] : searched.filter(MATCH[tab])), [searched, tab, previewState])

  const t = useTable(rows, {
    getId: (e: EmployerPage) => e.id,
    sorters: {
      name: (e) => e.name,
      runs: (e) => e.management,
      jobs: (e) => openJobCount(e),
      followers: (e) => e.followers,
      updated: (e) => e.updatedAt,
    },
    pageSize: 25,
  })

  const tabs = (Object.keys(MATCH) as TabKey[]).map((key) => ({
    key,
    label: { all: "All", managed: "Managed by Jobs Region", employer: "Run by the employer", handoff: "Hand-off pending" }[key],
    count: searched.filter(MATCH[key]).length,
  }))

  const claims = employers.flatMap((e) => pendingClaims(e).map((c) => ({ page: e, claim: c })))
  const filtered = search.trim() !== "" || tab !== "all" || industry !== ALL_INDUSTRIES

  const header = (
    <PageHeader
      title="Employers"
      description="Hiring profiles on Jobs Region. Create one for an employer who isn't here yet, post their jobs for them, and hand it over when they're ready."
      actions={<Button onClick={() => navigate("/employers/new")}>Create employer</Button>}
    />
  )

  if (previewState === "error")
    return (
      <div>
        {header}
        <ErrorState onRetry={() => setPreviewState("default")} />
      </div>
    )

  if (previewState === "empty" || employers.length === 0)
    return (
      <div>
        {header}
        <EmptyState
          icon={Building2}
          title="No hiring profiles yet"
          description="Create a hiring profile for a company and post its jobs from its careers page."
          action={<Button onClick={() => navigate("/employers/new")}>Create employer</Button>}
        />
      </div>
    )

  return (
    <div>
      {header}

      {claims.length > 0 && (
        <section aria-label="Claim requests" className="mb-8 rounded-xl border border-border p-5">
          <div className="flex items-start gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-cta-tint text-brand">
              <Hand className="size-5" strokeWidth={1.75} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="heading-card">
                {claims.length === 1 ? "1 claim request" : `${claims.length} claim requests`} to review
              </p>
              <p className="text-body2 text-muted-foreground">
                People asked from the app or website to take over their company's hiring profile. Check they work there, then approve to invite them as Owner.
              </p>
              <ul className="mt-3 divide-y divide-border border-t border-border">
                {claims.slice(0, 3).map(({ page, claim }) => (
                  <li key={claim.id}>
                    <Link
                      to={`/employers/${page.id}?section=handoff`}
                      className="-mx-2 flex items-center gap-3 rounded-md px-2 py-3 transition-colors hover:bg-muted"
                    >
                      <EmployerLogo page={page} />
                      <span className="min-w-0 flex-1 text-body2 text-foreground">
                        <b className="font-semibold">{claim.name}</b>, {claim.jobTitle}, wants to run <b className="font-semibold">{page.name}</b>
                        <span className="block truncate text-muted-foreground">
                          {claim.email} · asked {timeAgo(claim.date)} from the {claim.from.toLowerCase()}
                        </span>
                      </span>
                      <span className="text-body2 font-semibold text-foreground underline underline-offset-2">Review</span>
                      <ChevronRight className="size-4 text-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      <div className="mb-6 flex flex-col items-stretch gap-6">
        <PillTabs options={tabs} value={tab} onChange={setTab} />
        <FilterBar
          searchPlaceholder="Search name, handle or city"
          searchValue={search}
          onSearchChange={setSearch}
          filters={[{ label: ALL_INDUSTRIES, options: INDUSTRIES, value: industry, onChange: setIndustry }]}
        />
      </div>

      <div className="mb-2 flex items-center gap-3 text-body2 text-muted-foreground">
        <span>
          <span className="font-semibold text-foreground">{t.total.toLocaleString()}</span> {t.total === 1 ? "page" : "pages"}
        </span>
        {filtered && (
          <button
            type="button"
            onClick={() => {
              setSearch("")
              setTab("all")
              setIndustry(ALL_INDUSTRIES)
            }}
            className="font-semibold text-foreground underline underline-offset-2"
          >
            Clear filters
          </button>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="border-t border-border py-16 text-center">
          <p className="heading-card">No hiring profiles match</p>
          <p className="mt-1 text-body2 text-muted-foreground">Try a different search or show all pages.</p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <SortHead label="Employer" sortKey="name" sort={t.sort} onSort={t.toggleSort} />
              <SortHead label="Runs the profile" sortKey="runs" sort={t.sort} onSort={t.toggleSort} />
              <SortHead label="Open jobs" sortKey="jobs" sort={t.sort} onSort={t.toggleSort} align="right" />
              <SortHead label="Followers" sortKey="followers" sort={t.sort} onSort={t.toggleSort} align="right" />
              <SortHead label="Last updated" sortKey="updated" sort={t.sort} onSort={t.toggleSort} />
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {t.pagedRows.map((e) => (
              <TableRow key={e.id} onClick={() => navigate(`/employers/${e.id}`)} className="cursor-pointer">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <EmployerLogo page={e} />
                    <div className="min-w-0">
                      <EmployerName page={e} className="whitespace-nowrap text-body2 font-semibold text-foreground" />
                      <p className="text-caption text-muted-foreground">
                        jobsregion.com/{e.handle} · {e.industry}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <ManagementBadge management={e.management} />
                  <HandoffNote page={e} />
                </TableCell>
                <TableCell className="text-right tabular-nums text-foreground">{openJobCount(e)}</TableCell>
                <TableCell className="text-right tabular-nums text-foreground">{e.followers.toLocaleString()}</TableCell>
                <TableCell className="whitespace-nowrap">{timeAgo(e.updatedAt)}</TableCell>
                <TableCell className="text-right">
                  <RowMenu
                    items={[
                      { label: "Open profile", onSelect: () => navigate(`/employers/${e.id}`) },
                      ...(e.management === "managed"
                        ? [
                            { label: `Post a job for ${e.name}`, onSelect: () => navigate(`/jobs/new?employer=${e.id}`) },
                            { label: "Hand off to the employer", onSelect: () => navigate(`/employers/${e.id}?section=handoff`) },
                          ]
                        : []),
                      { label: "View on jobsregion.com", onSelect: () => window.open(`https://jobsregion.com/${e.handle}`, "_blank", "noreferrer") },
                    ]}
                  />
                </TableCell>
              </TableRow>
            ))}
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
        noun="pages"
      />
    </div>
  )
}

export default EmployersPage
