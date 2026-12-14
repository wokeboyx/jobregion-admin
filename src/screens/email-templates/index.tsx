import { Fragment, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Mail } from "@/components/icons"

import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PageHeader } from "@/components/page-header"
import { PillTabs } from "@/components/pill-tabs"
import { FilterBar } from "@/components/filter-bar"
import { EmptyState } from "@/components/page-state"
import { EMAIL_GROUPS, emailTemplates, fillSample, formatEdited, type EmailAudience, type EmailStatus } from "@/lib/email-templates"
import { ChannelList, StatusDot } from "./parts"

type TabKey = "all" | EmailStatus

const ALL_AUDIENCES = "All audiences"
const AUDIENCES: EmailAudience[] = ["Everyone", "Job seekers", "Employers", "Pro members", "Hiring profile team"]

function EmailTemplatesPage() {
  const navigate = useNavigate()
  // Read fresh on every visit so edits made on a template's page show here.
  const [templates] = useState(() => [...emailTemplates])
  const [tab, setTab] = useState<TabKey>("all")
  const [search, setSearch] = useState("")
  const [audience, setAudience] = useState(ALL_AUDIENCES)

  // Numbered in the order people meet them, before any filtering, so #1 is always the sign-up code.
  const order = useMemo(() => new Map(templates.map((t, i) => [t.id, i + 1])), [templates])

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return templates.filter(
      (t) =>
        (tab === "all" || t.status === tab) &&
        (audience === ALL_AUDIENCES || t.audience === audience) &&
        (!q || `${t.name} ${t.subject} ${fillSample(t.subject)} ${t.trigger}`.toLowerCase().includes(q)),
    )
  }, [templates, tab, audience, search])

  const tabs = [
    { key: "all" as const, label: "All", count: templates.length },
    { key: "Active" as const, label: "Active", count: templates.filter((t) => t.status === "Active").length },
    { key: "Draft" as const, label: "Drafts", count: templates.filter((t) => t.status === "Draft").length },
  ]
  const filtered = tab !== "all" || search !== "" || audience !== ALL_AUDIENCES
  const clear = () => {
    setTab("all")
    setSearch("")
    setAudience(ALL_AUDIENCES)
  }

  return (
    <div>
      <PageHeader
        title="Email templates"
        description="Every email Jobs Region sends on its own, in the order people get them, starting with the sign-up code."
      />

      <div className="mb-4 flex flex-col items-stretch gap-6">
        <PillTabs options={tabs} value={tab} onChange={setTab} />
        <FilterBar
          searchPlaceholder="Search by name, subject or when it's sent"
          searchValue={search}
          onSearchChange={setSearch}
          filters={[{ label: ALL_AUDIENCES, options: AUDIENCES, value: audience, onChange: setAudience }]}
        />
      </div>

      <div className="mb-2 flex items-center gap-3 text-body2 text-muted-foreground">
        <span>
          <span className="font-semibold text-foreground">{rows.length}</span> {rows.length === 1 ? "email" : "emails"}
        </span>
        {filtered && (
          <button type="button" onClick={clear} className="font-semibold text-foreground underline underline-offset-2">
            Clear filters
          </button>
        )}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="No emails match"
          description="Try a different search, status or audience."
          action={
            <Button variant="outline" onClick={clear}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <Table className="table-fixed">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[29%]">Email</TableHead>
              <TableHead className="w-[25%]">When it's sent</TableHead>
              <TableHead className="w-[14%]">Who gets it</TableHead>
              <TableHead className="w-[10%]">Channels</TableHead>
              <TableHead className="w-[8%]">Status</TableHead>
              <TableHead className="w-[14%]">Last edited</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {EMAIL_GROUPS.map((g) => {
              const inGroup = rows.filter((t) => t.group === g.key)
              if (inGroup.length === 0) return null
              return (
                <Fragment key={g.key}>
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={6} className="bg-muted pb-2.5 pt-5">
                      <p className="text-body2 font-semibold text-foreground">{g.title}</p>
                      <p className="text-caption text-muted-foreground">{g.description}</p>
                    </TableCell>
                  </TableRow>
                  {inGroup.map((t) => (
                    <TableRow key={t.id} onClick={() => navigate(`/email-templates/${t.id}`)} className="cursor-pointer">
                      <TableCell>
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 w-6 shrink-0 text-right text-caption tabular-nums text-muted-foreground">
                            {order.get(t.id)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-body2 font-semibold text-foreground">{t.name}</p>
                            <p className="truncate text-caption text-muted-foreground" title={fillSample(t.subject)}>
                              {fillSample(t.subject)}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-foreground">{t.trigger}</TableCell>
                      <TableCell>
                        <p className="text-foreground">{t.audience}</p>
                        <p className="text-caption">{t.essential ? "Always sent" : "Can turn off"}</p>
                      </TableCell>
                      <TableCell>
                        <ChannelList also={t.alsoSentAs} />
                      </TableCell>
                      <TableCell>
                        <StatusDot status={t.status} />
                      </TableCell>
                      <TableCell>
                        <p className="whitespace-nowrap tabular-nums text-foreground">{formatEdited(t.lastEdited)}</p>
                        <p className="truncate text-caption">{t.editedBy}</p>
                      </TableCell>
                    </TableRow>
                  ))}
                </Fragment>
              )
            })}
          </TableBody>
        </Table>
      )}
    </div>
  )
}

export default EmailTemplatesPage
