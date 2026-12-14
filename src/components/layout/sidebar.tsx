import { NavLink } from "react-router-dom"
import {
  LayoutDashboard,
  Users,
  Briefcase,
  Building2,
  Flag,
  Star,
  FolderTree,
  Megaphone,
  Crown,
  Newspaper,
  LifeBuoy,
  ShieldCheck,
  History,
  Inbox,
  Mail,
  Plug,
  Wallet,
  Send,
  SlidersHorizontal,
  ChartColumn,
  Share2,
  type IconComponent,
} from "@/components/icons"

import { cn } from "@/lib/utils"
import { users, jobs } from "@/lib/mock-data"
import { openReportCount, flaggedReviewCount } from "@/lib/trust-data"
import { pendingClaims } from "@/lib/employers-data"
import { useEmployers } from "@/screens/employers/store"

const pendingVerification = users.filter((u) => u.verification === "warning").length
const jobsPendingReview = jobs.filter((j) => j.statusLabel === "Pending Review").length

type Item = { to: string; label: string; icon: IconComponent; end?: boolean; count?: number }

/** Every admin section, grouped like the web app's Airbnb-style settings list. */
const GROUPS: { title?: string; items: Item[] }[] = [
  {
    items: [
      { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/analytics", label: "Analytics", icon: ChartColumn },
      { to: "/users", label: "Users", icon: Users, count: pendingVerification },
      { to: "/jobs", label: "Jobs", icon: Briefcase, count: jobsPendingReview },
      { to: "/reports", label: "Reports", icon: Flag, count: openReportCount },
      { to: "/inbox", label: "Inbox", icon: Inbox },
    ],
  },
  {
    title: "Marketplace",
    items: [
      { to: "/employers", label: "Employers", icon: Building2 },
      { to: "/reviews", label: "Reviews & hires", icon: Star, count: flaggedReviewCount },
      { to: "/categories", label: "Categories", icon: FolderTree },
      { to: "/job-sources", label: "Job sources", icon: Plug },
    ],
  },
  {
    title: "Money",
    items: [
      { to: "/payments", label: "Payments", icon: Wallet },
      { to: "/promotions", label: "Promotions", icon: Megaphone },
      { to: "/subscriptions", label: "Pro membership", icon: Crown },
    ],
  },
  {
    title: "Content",
    items: [
      { to: "/content", label: "Social posts", icon: Share2 },
      { to: "/blog", label: "Blog", icon: Newspaper },
      { to: "/support", label: "Help Center", icon: LifeBuoy },
      { to: "/announcements", label: "Announcements", icon: Send },
      { to: "/email-templates", label: "Email templates", icon: Mail },
    ],
  },
  {
    title: "Team",
    items: [
      { to: "/admins", label: "Admins and roles", icon: ShieldCheck },
      { to: "/audit-log", label: "Audit log", icon: History },
      { to: "/settings", label: "Marketplace rules", icon: SlidersHorizontal },
    ],
  },
]

/** Plain rows with big icons, the current one on a grey pill in bold; counts in brand orange. */
function Sidebar() {
  // Claim requests change as admins approve or decline them, so this count is live.
  const employerClaims = useEmployers().reduce((n, e) => n + pendingClaims(e).length, 0)
  return (
    <aside className="sticky top-20 h-[calc(100vh-80px)] w-[272px] shrink-0 overflow-y-auto border-r border-border bg-card px-4 py-6">
      <nav aria-label="Admin" className="flex flex-col gap-5">
        {GROUPS.map((group, i) => (
          <div key={group.title ?? i} className="flex flex-col gap-0.5">
            {group.title && <p className="px-4 pb-2 text-xs font-semibold text-muted-foreground">{group.title}</p>}
            {group.items.map(({ to, label, icon: Icon, end, count: fixed }) => {
              const count = to === "/employers" ? employerClaims : fixed
              return (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-4 rounded-md px-4 py-2.5 text-body1 text-foreground transition-colors",
                      isActive ? "bg-muted-strong font-semibold" : "hover:bg-muted",
                    )
                  }
                >
                  <Icon className="size-5 shrink-0" strokeWidth={1.75} />
                  <span className="flex-1">{label}</span>
                  {!!count && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-caption font-bold text-white">
                      {count}
                    </span>
                  )}
                </NavLink>
              )
            })}
          </div>
        ))}
      </nav>
      <p className="mt-8 px-4 text-caption text-muted-foreground">
        Icons by{" "}
        <a href="https://www.streamlinehq.com" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">
          Streamline
        </a>
        ,{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">
          CC BY 4.0
        </a>
      </p>
    </aside>
  )
}

export { Sidebar }
