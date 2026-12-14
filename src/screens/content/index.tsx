import { useEffect, useMemo, useState } from "react"
import { CalendarClock, Check, Copy, Link2, Megaphone, Pencil, Plus, Search } from "@/components/icons"

import { PageHeader } from "@/components/page-header"
import { PillTabs } from "@/components/pill-tabs"
import { RowMenu } from "@/components/row-menu"
import { EmptyState } from "@/components/page-state"
import { Button } from "@/components/ui/button"
import { Dialog, DialogTextButton } from "@/components/ui/dialog"
import { SelectMenu } from "@/components/ui/select-menu"
import { ANCHOR_DATE } from "@/lib/mock-data"
import { cn } from "@/lib/utils"
import { Toast } from "@/screens/email-templates/parts"
import { CHANNELS, TYPE_LABEL, postActions, useSocialPosts, type Channel, type PostStatus, type PostType, type SocialPost } from "./store"

type StatusTab = "all" | PostStatus

const STATUS_DOT: Record<PostStatus, string> = { Draft: "bg-muted-foreground", Scheduled: "bg-warning", Shared: "bg-success" }
const TYPES = Object.keys(TYPE_LABEL) as PostType[]
const FIELD =
  "w-full rounded-md border border-input bg-card px-4 text-body2 text-foreground placeholder:text-muted-foreground outline-none focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-foreground"

/** "Thu 9 Jul, 09:00" for scheduled posts, "9 Jul 2026" otherwise. */
function when(p: SocialPost) {
  const [day, time] = p.date.split("T")
  const d = new Date(`${day}T00:00:00`)
  const date = d.toLocaleDateString("en-GB", { weekday: time ? "short" : undefined, day: "numeric", month: "short", year: time ? undefined : "numeric" })
  const prefix = p.status === "Scheduled" ? "Goes out" : p.status === "Shared" ? "Shared" : "Made"
  return `${prefix} ${date}${time ? `, ${time}` : ""}`
}

function copy(text: string) {
  void navigator.clipboard?.writeText(text).catch(() => {})
}

function ChannelChips({ channels }: { channels: Channel[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {channels.map((c) => (
        <span key={c} className="rounded-full border border-input px-2.5 py-0.5 text-caption font-medium text-foreground">
          {c}
        </span>
      ))}
    </div>
  )
}

function PostCard({
  post,
  onToast,
  onEdit,
  onSchedule,
}: {
  post: SocialPost
  onToast: (m: string) => void
  onEdit: () => void
  onSchedule: () => void
}) {
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-card">
      <div className="flex gap-4 p-5">
        {post.image && <img src={post.image} alt="" className="size-24 shrink-0 rounded-lg object-cover" />}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-caption font-semibold text-muted-foreground">
                {TYPE_LABEL[post.type]}
                {post.source && ` · ${post.source}`}
              </p>
              <p className="truncate text-body1 font-semibold text-foreground" title={post.title}>
                {post.title}
              </p>
            </div>
            <RowMenu
              items={[
                { label: "Edit caption", onSelect: onEdit },
                { label: post.status === "Scheduled" ? "Change schedule" : "Schedule", onSelect: onSchedule },
                ...(post.status !== "Draft" ? [{ label: "Move back to drafts", onSelect: () => postActions.update(post.id, { status: "Draft", date: ANCHOR_DATE }) }] : []),
                { label: "Delete", destructive: true, onSelect: () => postActions.remove(post.id) },
              ]}
            />
          </div>
          <p className="mt-2 line-clamp-3 whitespace-pre-line text-body2 text-foreground">{post.caption}</p>
          <a href={post.link} target="_blank" rel="noreferrer" className="mt-2 block truncate text-caption text-muted-foreground underline underline-offset-2">
            {post.link.replace(/^https?:\/\//, "")}
          </a>
        </div>
      </div>

      <div className="mt-auto space-y-3 border-t border-border px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ChannelChips channels={post.channels} />
          <span className="inline-flex items-center gap-2 whitespace-nowrap text-body2 text-foreground">
            <span className={cn("size-2 rounded-full", STATUS_DOT[post.status])} />
            {post.status}
            <span className="text-muted-foreground">· {when(post)}</span>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              copy(post.caption)
              onToast("Caption copied")
            }}
          >
            <Copy /> Copy caption
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              copy(post.link)
              onToast("Link copied")
            }}
          >
            <Link2 /> Copy link
          </Button>
          <Button variant="ghost" size="sm" onClick={onEdit}>
            <Pencil /> Edit
          </Button>
          <Button variant="ghost" size="sm" onClick={onSchedule}>
            <CalendarClock /> Schedule
          </Button>
          {post.status !== "Shared" && (
            <Button
              size="sm"
              className="ml-auto text-primary-foreground"
              onClick={() => {
                postActions.markShared(post.id)
                onToast("Marked as shared")
              }}
            >
              <Check /> Mark as shared
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}

type Draft = Pick<SocialPost, "type" | "title" | "caption" | "link" | "channels" | "image">
const EMPTY_DRAFT: Draft = { type: "tip", title: "", caption: "", link: "https://jobsregion.com", channels: ["WhatsApp"] }

/** Write a new post or edit one: caption, link and channels, with the image shown when there is one. */
function PostDialog({ open, post, onClose, onSaved }: { open: boolean; post: SocialPost | null; onClose: () => void; onSaved: (m: string) => void }) {
  const [draft, setDraft] = useState<Draft>(() =>
    post ? { type: post.type, title: post.title, caption: post.caption, link: post.link, channels: post.channels, image: post.image } : EMPTY_DRAFT,
  )
  const [tried, setTried] = useState(false)

  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }))
  const toggle = (c: Channel) => patch({ channels: draft.channels.includes(c) ? draft.channels.filter((x) => x !== c) : [...draft.channels, c] })
  const valid = draft.title.trim() && draft.caption.trim() && draft.channels.length > 0
  const tooLongForX = draft.channels.includes("X") && draft.caption.length + 24 > 280

  const save = () => {
    setTried(true)
    if (!valid) return
    if (post) postActions.update(post.id, { ...draft, title: draft.title.trim(), caption: draft.caption.trim() })
    else postActions.add({ ...draft, title: draft.title.trim(), caption: draft.caption.trim() })
    onSaved(post ? "Post saved" : "Draft added")
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={post ? "Edit post" : "New post"}
      width="w-[640px]"
      footer={
        <>
          <DialogTextButton onClick={onClose}>Cancel</DialogTextButton>
          <Button size="lg" onClick={save}>
            {post ? "Save" : "Add draft"}
          </Button>
        </>
      }
    >
      <div className="space-y-5 p-6">
        {!post && (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">Type</p>
            <SelectMenu variant="field" value={draft.type} onChange={(v) => patch({ type: v as PostType })} options={TYPES.map((t) => ({ value: t, label: TYPE_LABEL[t] }))} />
          </div>
        )}
        <div className="space-y-2">
          <label htmlFor="post-title" className="text-sm font-semibold text-foreground">
            What it's about
          </label>
          <input id="post-title" value={draft.title} onChange={(e) => patch({ title: e.target.value })} placeholder="e.g. Cleaners wanted in Abuja" className={cn(FIELD, "h-12")} />
          <p className="text-caption text-muted-foreground">Only the team sees this.</p>
        </div>
        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <label htmlFor="post-caption" className="text-sm font-semibold text-foreground">
              Caption
            </label>
            <span className={cn("text-caption tabular-nums", tooLongForX ? "text-destructive" : "text-muted-foreground")}>{draft.caption.length} characters</span>
          </div>
          <textarea
            id="post-caption"
            rows={6}
            value={draft.caption}
            onChange={(e) => patch({ caption: e.target.value })}
            placeholder="What people will read"
            className={cn(FIELD, "resize-y py-3 leading-6")}
          />
          {tooLongForX && <p className="text-caption text-destructive">Too long for X with the link. Keep it under about 255 characters.</p>}
        </div>
        <div className="space-y-2">
          <label htmlFor="post-link" className="text-sm font-semibold text-foreground">
            Link
          </label>
          <input id="post-link" value={draft.link} onChange={(e) => patch({ link: e.target.value })} className={cn(FIELD, "h-12")} />
        </div>
        <div className="space-y-2">
          <p className="text-sm font-semibold text-foreground">Channels</p>
          <div className="flex flex-wrap gap-2">
            {CHANNELS.map((c) => {
              const on = draft.channels.includes(c)
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(c)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors",
                    on ? "border-foreground bg-foreground text-white" : "border-input text-foreground hover:border-foreground",
                  )}
                >
                  {on && <Check className="size-3.5" strokeWidth={2.5} />}
                  {c}
                </button>
              )
            })}
          </div>
        </div>
        {draft.image && (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">Image</p>
            <div className="flex items-center gap-4">
              <img src={draft.image} alt="" className="h-24 w-36 rounded-lg object-cover" />
              <button type="button" onClick={() => patch({ image: undefined })} className="text-body2 font-semibold text-foreground underline underline-offset-2">
                Remove image
              </button>
            </div>
          </div>
        )}
        {tried && !valid && <p className="text-body2 text-destructive">Add what it's about, a caption and at least one channel.</p>}
      </div>
    </Dialog>
  )
}

function ScheduleDialog({ post, onClose, onSaved }: { post: SocialPost | null; onClose: () => void; onSaved: (m: string) => void }) {
  const [d, t] = post?.status === "Scheduled" ? post.date.split("T") : []
  const [date, setDate] = useState(d ?? ANCHOR_DATE)
  const [time, setTime] = useState(t ?? "09:00")
  const past = date < ANCHOR_DATE
  return (
    <Dialog
      open={post !== null}
      onClose={onClose}
      title="Schedule post"
      footer={
        <>
          <DialogTextButton onClick={onClose}>Cancel</DialogTextButton>
          <Button
            size="lg"
            disabled={!date || past}
            onClick={() => {
              if (!post) return
              postActions.schedule(post.id, `${date}T${time || "09:00"}`)
              onSaved("Post scheduled")
              onClose()
            }}
          >
            Schedule
          </Button>
        </>
      }
    >
      <div className="space-y-5 p-6">
        <p className="text-body1 text-muted-foreground">Pick when this should go out. We'll remind the team to share it then.</p>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label htmlFor="schedule-date" className="text-sm font-semibold text-foreground">
              Date
            </label>
            <input id="schedule-date" type="date" min={ANCHOR_DATE} value={date} onChange={(e) => setDate(e.target.value)} className={cn(FIELD, "h-12")} />
          </div>
          <div className="space-y-2">
            <label htmlFor="schedule-time" className="text-sm font-semibold text-foreground">
              Time
            </label>
            <input id="schedule-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className={cn(FIELD, "h-12")} />
          </div>
        </div>
        {past && <p className="text-body2 text-destructive">Pick today or a later date.</p>}
        {post && <ChannelChips channels={post.channels} />}
      </div>
    </Dialog>
  )
}

function ContentPage() {
  const posts = useSocialPosts()
  const [status, setStatus] = useState<StatusTab>("all")
  const [channel, setChannel] = useState("all")
  const [type, setType] = useState("all")
  const [search, setSearch] = useState("")
  const [editing, setEditing] = useState<SocialPost | null>(null)
  const [creating, setCreating] = useState(false)
  const [scheduling, setScheduling] = useState<SocialPost | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2200)
    return () => clearTimeout(t)
  }, [toast])

  const scoped = useMemo(() => {
    const q = search.trim().toLowerCase()
    return posts.filter(
      (p) =>
        (channel === "all" || p.channels.includes(channel as Channel)) &&
        (type === "all" || p.type === type) &&
        (!q || `${p.title} ${p.caption}`.toLowerCase().includes(q)),
    )
  }, [posts, channel, type, search])

  const rows = useMemo(() => {
    const list = status === "all" ? scoped : scoped.filter((p) => p.status === status)
    // Scheduled soonest first, then drafts and shared newest first.
    const rank: Record<PostStatus, number> = { Scheduled: 0, Draft: 1, Shared: 2 }
    return [...list].sort((a, b) => rank[a.status] - rank[b.status] || (a.status === "Scheduled" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)))
  }, [scoped, status])

  const count = (s: PostStatus) => scoped.filter((p) => p.status === s).length
  const tabs = [
    { key: "all" as const, label: "All", count: scoped.length },
    { key: "Draft" as const, label: "Drafts", count: count("Draft") },
    { key: "Scheduled" as const, label: "Scheduled", count: count("Scheduled") },
    { key: "Shared" as const, label: "Shared", count: count("Shared") },
  ]
  const filtered = channel !== "all" || type !== "all" || search.trim() !== "" || status !== "all"

  return (
    <div>
      <PageHeader
        title="Social posts"
        description="Posts for WhatsApp, Telegram, X, Instagram, LinkedIn and Facebook, made from new jobs, numbers, stories and blog posts. Copy, share, then mark as shared."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus /> New post
          </Button>
        }
      />

      <div className="mb-6 flex flex-col gap-6">
        <PillTabs options={tabs} value={status} onChange={setStatus} />
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative h-9 w-[26rem] max-w-full shrink-0">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              placeholder="Search captions"
              aria-label="Search captions"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full rounded-full border border-input bg-card pl-9 pr-3.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-foreground"
            />
          </div>
          <SelectMenu aria-label="Channel" value={channel} onChange={setChannel} options={[{ value: "all", label: "All channels" }, ...CHANNELS]} />
          <SelectMenu
            aria-label="Type"
            value={type}
            onChange={setType}
            options={[{ value: "all", label: "All types" }, ...TYPES.map((t) => ({ value: t, label: TYPE_LABEL[t] }))]}
          />
        </div>
      </div>

      <div className="mb-4 flex items-center gap-3 text-body2 text-muted-foreground">
        <span>
          <span className="font-semibold text-foreground">{rows.length}</span> {rows.length === 1 ? "post" : "posts"}
        </span>
        {filtered && (
          <button
            type="button"
            onClick={() => {
              setChannel("all")
              setType("all")
              setSearch("")
              setStatus("all")
            }}
            className="font-semibold text-foreground underline underline-offset-2"
          >
            Clear filters
          </button>
        )}
      </div>

      {rows.length === 0 ? (
        posts.length === 0 ? (
          <EmptyState icon={Megaphone} title="No posts yet" description="Write one, or wait for new jobs and stories to fill this up." action={<Button onClick={() => setCreating(true)}>New post</Button>} />
        ) : (
          <div className="border-t border-border py-16 text-center">
            <p className="heading-card">No posts match these filters</p>
            <p className="mt-1 text-body2 text-muted-foreground">Try a different channel or type, or clear the filters.</p>
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 gap-5 2xl:grid-cols-2">
          {rows.map((p) => (
            <PostCard key={p.id} post={p} onToast={setToast} onEdit={() => setEditing(p)} onSchedule={() => setScheduling(p)} />
          ))}
        </div>
      )}

      <PostDialog
        key={editing ? `edit-${editing.id}` : creating ? "post-new" : "post-closed"}
        open={creating || editing !== null}
        post={editing}
        onClose={() => {
          setCreating(false)
          setEditing(null)
        }}
        onSaved={setToast}
      />
      <ScheduleDialog key={scheduling ? `schedule-${scheduling.id}` : "schedule-closed"} post={scheduling} onClose={() => setScheduling(null)} onSaved={setToast} />
      <Toast message={toast} />
    </div>
  )
}

export default ContentPage
