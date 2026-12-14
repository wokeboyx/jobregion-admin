// Generates src/components/icons/index.ts from Streamline Core Duo (@iconify-json/streamline-color, CC BY 4.0).
// Only the icons listed in MAP end up in the bundle. Run with `npm run icons` after editing MAP.
//
// Each entry maps the name the app imports (kept from lucide-react) to a Streamline icon:
//   src     Streamline Core Duo icon name (never the "-flat" variants)
//   pad     extra viewBox padding (in 14px grid units) for icons drawn edge to edge, so they sit at lucide's size
//   rotate  degrees, around the centre
//   flipX   mirror horizontally
//   skewX   degrees, around the centre
//   body    hand-drawn path in Streamline's 14x14 grid and stroke style, for the few shapes the set lacks
import { readFileSync, writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const set = JSON.parse(readFileSync(resolve(root, "node_modules/@iconify-json/streamline-color/icons.json"), "utf8"))

const line = (d) => `<path fill="none" stroke="#4147d5" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`
const circle = '<path fill="#d7e0ff" d="M7 13.5a6.5 6.5 0 1 0 0-13a6.5 6.5 0 0 0 0 13"/>' + line("M7 13.5a6.5 6.5 0 1 0 0-13a6.5 6.5 0 0 0 0 13")

const MAP = {
  // Arrows. Streamline has one plain arrow (arrow-up-1); the rest are it, turned.
  ArrowUp: { src: "arrow-up-1", pad: 2 },
  ArrowDown: { src: "arrow-up-1", pad: 2, rotate: 180 },
  ArrowLeft: { src: "arrow-up-1", pad: 2, rotate: 270 },
  ArrowRight: { src: "arrow-up-1", pad: 2, rotate: 90 },
  ArrowUpRight: { src: "arrow-up-1", pad: 2.5, rotate: 45 },
  ArrowDownRight: { src: "arrow-up-1", pad: 2.5, rotate: 135 },
  ArrowDownToLine: { src: "arrow-down-2", pad: 1.5 },
  ArrowUpFromLine: { src: "arrow-down-2", pad: 1.5, rotate: 180 },
  // Chevrons: the head of arrow-up-1, on its own (the set has no chevrons).
  ChevronDown: { body: line("M3.5 5.25L7 8.75l3.5-3.5") },
  ChevronLeft: { body: line("M8.75 3.5L5.25 7l3.5 3.5") },
  ChevronRight: { body: line("M5.25 3.5L8.75 7l-3.5 3.5") },
  ChevronsUpDown: { body: line("M4.5 5L7 2.5L9.5 5M4.5 9L7 11.5L9.5 9") },

  // Status
  Check: { src: "check", pad: 2 },
  CheckCircle2: { body: circle + line("M4.25 7.25L6.1 9.1L9.75 5") },
  CircleCheck: { body: circle + line("M4.25 7.25L6.1 9.1L9.75 5") },
  AlertCircle: { body: circle + line("M7 3.75v4m0 2.5a.25.25 0 0 1 0-.5m0 .5a.25.25 0 0 0 0-.5") },
  CircleAlert: { body: circle + line("M7 3.75v4m0 2.5a.25.25 0 0 1 0-.5m0 .5a.25.25 0 0 0 0-.5") },
  AlertTriangle: { src: "warning-triangle" },
  Info: { src: "information-circle" },
  BadgeCheck: { body: circle + line("M4.25 7.25L6.1 9.1L9.75 5") },
  ShieldCheck: { src: "shield-check" },
  Shield: { src: "shield-1" },
  ShieldBan: { src: "chat-bubble-square-block" },
  Flag: { src: "triangle-flag" },
  Star: { src: "star-1" },
  Crown: { src: "crown" },
  Zap: { src: "flash-1" },
  Sparkles: { src: "star-2" },

  // Actions
  Plus: { src: "add-1", pad: 2 },
  PlusCircle: { src: "add-circle" },
  Minus: { src: "subtract-1", pad: 2 },
  X: { src: "delete-1", pad: 3 },
  Search: { src: "magnifying-glass" },
  SearchX: { src: "magnifying-glass" },
  Pencil: { src: "pencil" },
  Trash2: { src: "recycle-bin-2" },
  Copy: { src: "copy-paste" },
  Download: { src: "download-circle" },
  Upload: { src: "upload-circle" },
  ExternalLink: { src: "expand-window-2" },
  Link2: { src: "link-chain" },
  Share2: { src: "share-link" },
  Send: { src: "send-email" },
  LogOut: { src: "logout-1" },
  Eye: { src: "visible" },
  SlidersHorizontal: { src: "vertical-slider-square", rotate: 90 },
  // The dots of horizontal-menu-circle, without its ring and a touch bigger so they read at 16px.
  MoreHorizontal: { body: [2.5, 7, 11.5].map((x) => `<circle fill="#4147d5" cx="${x}" cy="7" r="1.1"/>`).join("") },
  Menu: { body: line("M2 3.5h10M2 7h10M2 10.5h10") },
  History: { src: "fastforward-clock", flipX: true },

  // Layout
  LayoutDashboard: { src: "dashboard-3" },
  LayoutGrid: { src: "layout-window-8" },
  Grid2x2: { src: "layout-window-8" },
  LayoutPanelTop: { src: "layout-window-2" },
  PanelTop: { src: "layout-window-2" },
  PanelRight: { src: "layout-window-1", flipX: true },
  List: { src: "bullet-list" },
  FolderTree: { src: "hierarchy-2" },
  ChartColumn: { src: "graph-bar-increase" },

  // Text editing
  Bold: { src: "text-style" },
  Italic: { src: "text-style", skewX: -14 },
  Heading2: { src: "heading-2-paragraph-styles-heading" },
  Hash: { src: "sign-hashtag" },
  Code2: { src: "bracket" },
  Image: { src: "landscape-2" },
  ImagePlus: { src: "edit-image-photo" },

  // Files and messages
  FileText: { src: "hand-held" },
  FileSpreadsheet: { src: "task-list" },
  Newspaper: { src: "news-paper" },
  Inbox: { src: "inbox-tray-1" },
  Mail: { src: "mail-send-envelope" },
  MailCheck: { src: "send-email" },
  MessageCircle: { src: "chat-bubble-oval" },
  MessageSquare: { src: "chat-bubble-text-square" },
  MessageSquareText: { src: "chat-bubble-text-square" },
  Megaphone: { src: "announcement-megaphone" },
  Rss: { src: "rss-symbol" },
  Bell: { src: "ringing-bell-notification" },
  BellRing: { src: "ringing-bell-notification" },
  Webhook: { src: "hierarchy-13" },
  Plug: { src: "electric-cord-1" },

  // Time
  Calendar: { src: "blank-calendar" },
  CalendarDays: { src: "blank-calendar" },
  CalendarClock: { src: "calendar-jump-to-date" },
  Clock: { src: "circle-clock" },

  // People and places
  Users: { src: "user-multiple-group" },
  UserRound: { src: "user-single-neutral-male" },
  UserPlus: { src: "user-add-plus" },
  IdCard: { src: "user-identifier-card" },
  KeyRound: { src: "key" },
  Hand: { src: "business-handshake" },
  LifeBuoy: { src: "customer-support-1" },
  Building2: { src: "building-2" },
  Home: { src: "home-4" },
  House: { src: "home-4" },
  MapPin: { src: "location-pin-3" },
  Globe: { src: "web" },
  Phone: { src: "phone" },
  Smartphone: { src: "phone-mobile-phone" },
  Monitor: { src: "screen-1" },
  Laptop: { src: "laptop-camera" },
  Wallet: { src: "wallet" },

  // Work and category icons
  Briefcase: { src: "bag-suitcase-1" },
  BriefcaseBusiness: { src: "bag-suitcase-2" },
  Calculator: { src: "calculator-1" },
  Camera: { src: "camera-1" },
  Car: { src: "car-taxi-1" },
  Truck: { src: "shipping-truck" },
  Factory: { src: "production-belt" },
  GraduationCap: { src: "graduation-cap" },
  HardHat: { src: "traffic-cone" },
  Wrench: { src: "wrench" },
  Scissors: { src: "cut" },
  Scale: { src: "justice-scale-1" },
  Stethoscope: { src: "stethoscope" },
  Sprout: { src: "sprout" },
  PawPrint: { src: "pet-paw" },
  PartyPopper: { src: "party-popper" },
  UtensilsCrossed: { src: "fork-knife" },
  Shirt: { src: "necktie" },
  Baby: { src: "smiley-cute" },
  Dumbbell: { src: "ball" },
}

/** Recolours Streamline's fixed palette so the icon follows the text colour and the app's --icon-duo tint. */
function recolour(body) {
  return body
    .replaceAll('stroke="#4147d5"', 'stroke="currentColor"')
    .replaceAll('fill="#4147d5"', 'fill="currentColor"')
    .replace(/<(path|circle|rect|ellipse|use)\b([^>]*?)(\/?)>/g, (_, tag, attrs, close) => {
      if (attrs.includes('fill="#d7e0ff"')) attrs = attrs.replace(' fill="#d7e0ff"', "") // inherits the svg's duo fill
      else if (attrs.includes('fill="#fff"')) attrs = attrs.replace(' fill="#fff"', ' class="sl-surface"')
      else if (!/ fill="/.test(attrs)) attrs = ' fill="none"' + attrs
      return `<${tag}${attrs}${close}>`
    })
    .replace(/<g fill="none"/g, "<g")
}

const out = []
const fail = []
for (const [name, spec] of Object.entries(MAP)) {
  let body = spec.body
  if (!body) {
    const icon = set.icons[spec.src]
    if (!icon || spec.src.endsWith("-flat")) {
      fail.push(`${name}: no Core Duo icon "${spec.src}"`)
      continue
    }
    body = icon.body
  }
  body = recolour(body)
  const t = []
  if (spec.rotate) t.push(`rotate(${spec.rotate} 7 7)`)
  if (spec.flipX) t.push("matrix(-1 0 0 1 14 0)")
  if (spec.skewX) t.push(`translate(7 7) skewX(${spec.skewX}) translate(-7 -7)`)
  if (t.length) body = `<g transform="${t.join(" ")}">${body}</g>`
  const vb = 14 + 2 * (spec.pad ?? 0)
  out.push(`export const ${name} = createIcon(${JSON.stringify(name)}, ${vb}, ${JSON.stringify(body)})`)
}
if (fail.length) {
  console.error(fail.join("\n"))
  process.exit(1)
}

writeFileSync(
  resolve(root, "src/components/icons/index.ts"),
  `// Generated by scripts/generate-icons.mjs from Streamline Core Duo (streamlinehq.com, CC BY 4.0). Do not edit.
// To add an icon, add it to MAP in that script and run \`npm run icons\`.
import { createIcon } from "./icon"

export type { IconComponent, IconProps } from "./icon"

${out.join("\n")}
`,
)
console.log(`Wrote ${out.length} icons`)
