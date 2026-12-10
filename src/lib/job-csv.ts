/**
 * Bulk upload of professional jobs from a CSV, for admins. Parsing and checking only, no UI: the upload page shows the
 * rows, lets the team fix them, and posts the good ones with publishJob. A backend would run the same checks.
 *
 * Every column that is a dropdown in "Post a job" (category, subcategory, employment type, work arrangement, state,
 * years of experience) is checked against the same lists the form uses, and the upload page offers the same dropdowns
 * to fix a cell, so the CSV can never carry a value the form wouldn't allow.
 */
import { ANCHOR_DATE, type JobCategory } from "@/lib/mock-data"
import { ARRANGEMENTS, EMPLOYMENT, EMPTY, EXPERIENCE, STATES, addDays, type Draft } from "@/screens/post-job/draft"

export const MAX_ROWS = 200
export const MAX_FILE_MB = 2

export const COLUMNS = [
  "title",
  "category",
  "subcategory",
  "employment_type",
  "work_arrangement",
  "state",
  "experience",
  "salary_min",
  "salary_max",
  "closes_on",
  "about_the_role",
  "apply_link",
  "apply_email",
] as const
export type Column = (typeof COLUMNS)[number]
export type Values = Record<Column, string>
export type Option = { value: string; label: string }

export type FieldKind = "text" | "long" | "money" | "date" | "select"

export interface ColumnSpec {
  col: Column
  /** What the form calls it. */
  label: string
  kind: FieldKind
  required: boolean | "unless remote"
  help: string
}

const experienceLabel = (y: string) => (y === "0" ? "No experience needed" : `${y}+ year${y === "1" ? "" : "s"}`)

export const SPECS: ColumnSpec[] = [
  { col: "title", label: "Job title", kind: "text", required: true, help: "The job title, e.g. Accountant. At least 5 characters." },
  { col: "category", label: "Category", kind: "select", required: true, help: "One of the categories in Categories (see the list below)." },
  { col: "subcategory", label: "Subcategory", kind: "select", required: false, help: "Optional. Must belong to the category you chose." },
  { col: "employment_type", label: "Employment type", kind: "select", required: true, help: `${EMPLOYMENT.map((e) => e[0]).join(", ")}.` },
  { col: "work_arrangement", label: "Work arrangement", kind: "select", required: true, help: "On-site, Remote or Hybrid." },
  { col: "state", label: "State", kind: "select", required: "unless remote", help: "The Nigerian state, e.g. Lagos, Rivers, FCT (Abuja). Leave empty for remote jobs." },
  { col: "experience", label: "Years of experience", kind: "select", required: true, help: `Years required: ${EXPERIENCE.join(", ")}. 0 means no experience needed.` },
  { col: "salary_min", label: "Minimum salary (₦)", kind: "money", required: true, help: "Naira per month, digits only, e.g. 350000." },
  { col: "salary_max", label: "Maximum salary (₦)", kind: "money", required: false, help: "Naira per month. Leave empty for one fixed amount." },
  { col: "closes_on", label: "Closing date", kind: "date", required: false, help: "The last day to apply, YYYY-MM-DD, e.g. 2027-01-31. Must be a future date. Leave empty to keep it open until filled." },
  { col: "about_the_role", label: "About the role", kind: "long", required: true, help: "A short description of the job. At least 20 characters." },
  { col: "apply_link", label: "Apply link", kind: "text", required: false, help: "Where to apply, starting with https://." },
  { col: "apply_email", label: "Apply email", kind: "text", required: false, help: "Where applicants send their CV. With neither a link nor an email, people apply by messaging in Jobs Region." },
]
export const REQUIRED = SPECS.filter((s) => s.required === true).map((s) => s.col)
export const specOf = (c: Column) => SPECS.find((s) => s.col === c)!

/* ───────────── The dropdown lists (the same ones "Post a job" uses) ───────────── */

/** Categories people can pick for a new job: hidden ones stay on old jobs only. */
export const openCategories = (cats: JobCategory[]) => cats.filter((c) => !c.hidden)
const openSubs = (c?: JobCategory) => (c?.subcategories ?? []).filter((s) => !s.hidden)

const norm = (s: string) => s.trim().toLowerCase()
const loose = (s: string) => norm(s).replace(/[^a-z0-9+]/g, "")
const key = (s: string) => norm(s).replace(/[\s-]+/g, "_")

function findCategory(cats: JobCategory[], v: string) {
  const l = loose(v)
  return l ? openCategories(cats).find((c) => loose(c.name) === l || loose(c.id) === l) : undefined
}
const findSub = (cat: JobCategory | undefined, v: string) => {
  const l = loose(v)
  return l ? openSubs(cat).find((s) => loose(s.name) === l) : undefined
}
const findEmployment = (v: string) => EMPLOYMENT.find(([id, label]) => loose(id) === loose(v) || loose(label) === loose(v))?.[0]
function findArrangement(v: string) {
  const l = loose(v)
  if (["onsite", "office", "inoffice", "inperson"].includes(l)) return "On-site"
  return ARRANGEMENTS.find(([id, label]) => loose(id) === l || loose(label) === l)?.[1]
}
function findState(v: string) {
  const l = loose(v)
  if (!l) return undefined
  if (["abuja", "fct", "fctabuja"].includes(l)) return "FCT (Abuja)"
  return STATES.find((s) => loose(s) === l || loose(s) === `${l}state`)
}
function findExperience(v: string) {
  const l = norm(v)
  if (/^(none|no experience( needed)?|entry level|fresher)$/.test(l)) return "0"
  const m = /^(\d+)\s*\+?\s*(years?|yrs?)?$/.exec(l)
  return m && EXPERIENCE.includes(String(+m[1])) ? String(+m[1]) : undefined
}

/**
 * What the dropdown for a column offers, given the rest of the row (subcategory depends on category). The option's value
 * is what gets written into the cell, so a fixed row reads the same as a correct CSV. Undefined for columns without one.
 */
export function optionsFor(col: Column, values: Values, cats: JobCategory[]): Option[] | undefined {
  switch (col) {
    case "category":
      return openCategories(cats).map((c) => ({ value: c.name, label: c.name }))
    case "subcategory":
      return openSubs(findCategory(cats, values.category)).map((s) => ({ value: s.name, label: s.name }))
    case "employment_type":
      return EMPLOYMENT.map(([value, label]) => ({ value, label }))
    case "work_arrangement":
      return ARRANGEMENTS.map(([, label]) => ({ value: label, label }))
    case "state":
      return STATES.map((s) => ({ value: s, label: s }))
    case "experience":
      return EXPERIENCE.map((y) => ({ value: y, label: experienceLabel(y) }))
    default:
      return undefined
  }
}

/* ───────────── Parsing ───────────── */

/**
 * RFC 4180-style CSV: quoted fields, "" for a quote inside quotes, commas and line breaks inside quotes, CRLF or LF.
 * Strips a UTF-8 byte order mark (Excel's "CSV UTF-8" adds one). Returns rows of raw cells.
 */
export function parseCsv(text: string): string[][] {
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cell += '"'
          i++
        } else quoted = false
      } else cell += c
    } else if (c === '"' && cell === "") quoted = true
    else if (c === ",") {
      row.push(cell)
      cell = ""
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ""
    } else cell += c
  }
  if (cell !== "" || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows
}

const csvCell = (s: string) => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
const csvLine = (cells: string[]) => cells.map(csvCell).join(",")

/* ───────────── Checking ───────────── */

export type Errors = Partial<Record<Column, string>>

export interface CheckedRow {
  /** The row number in the spreadsheet (the header is row 1). */
  line: number
  /** The cells with dropdown values tidied to the form's wording ("full-time" becomes "Full time"). */
  values: Values
  errors: Errors
  ok: boolean
}

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const URL_OK = /^https?:\/\/[^\s/.]+\.[^\s]+$/i
const money = (s: string) => s.replace(/[₦,\s]|ngn|naira/gi, "")

/** YYYY-MM-DD, or DD/MM/YYYY (how Excel shows dates in Nigeria if it reformats the column). Returns YYYY-MM-DD. */
export function toIso(s: string): string | undefined {
  const t = s.trim()
  let y: number, m: number, d: number
  let r = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t)
  if (r) [y, m, d] = [+r[1], +r[2], +r[3]]
  else if ((r = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t))) [d, m, y] = [+r[1], +r[2], +r[3]]
  else return undefined
  const dt = new Date(y, m - 1, d)
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return undefined
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`
}

const listOf = (xs: string[]) => xs.join(", ")

/** Checks one row against the form's rules. Dropdown cells that match an option loosely are tidied to that option. */
export function checkRow(raw: Values, line: number, cats: JobCategory[]): CheckedRow {
  const values = { ...raw }
  const errors: Errors = {}
  const v = (c: Column) => values[c].trim()

  if (!v("title")) errors.title = "Title is missing"
  else if (v("title").length < 5) errors.title = "Title is too short (at least 5 characters)"

  const cat = findCategory(cats, v("category"))
  if (!v("category")) errors.category = "Category is missing"
  else if (!cat) {
    const hidden = cats.find((c) => c.hidden && loose(c.name) === loose(v("category")))
    errors.category = hidden ? `“${hidden.name}” is hidden, so new jobs can’t use it` : `“${v("category")}” isn’t a category. Pick one from the list`
  } else values.category = cat.name

  if (v("subcategory")) {
    if (cat) {
      const sub = findSub(cat, v("subcategory"))
      if (sub) values.subcategory = sub.name
      else errors.subcategory = `“${v("subcategory")}” isn’t a subcategory of ${cat.name}`
    }
  }

  const emp = findEmployment(v("employment_type"))
  if (!v("employment_type")) errors.employment_type = "Employment type is missing"
  else if (!emp) errors.employment_type = `Employment type must be ${listOf(EMPLOYMENT.map((e) => e[0]))}`
  else values.employment_type = emp

  const arr = findArrangement(v("work_arrangement"))
  if (!v("work_arrangement")) errors.work_arrangement = "Work arrangement is missing"
  else if (!arr) errors.work_arrangement = "Work arrangement must be On-site, Remote or Hybrid"
  else values.work_arrangement = arr

  const remote = arr === "Remote"
  if (remote) values.state = ""
  else {
    const st = findState(v("state"))
    if (!v("state")) {
      if (arr) errors.state = "State is missing (needed unless the job is remote)"
    } else if (!st) errors.state = `“${v("state")}” isn’t a Nigerian state we list`
    else values.state = st
  }

  const exp = findExperience(v("experience"))
  if (!v("experience")) errors.experience = "Years of experience is missing"
  else if (!exp) errors.experience = `Years of experience must be one of ${listOf(EXPERIENCE)}`
  else values.experience = exp

  const min = money(v("salary_min"))
  const max = money(v("salary_max"))
  const minOk = /^\d+$/.test(min) && +min > 0
  const maxOk = /^\d+$/.test(max) && +max > 0
  if (!v("salary_min")) errors.salary_min = "Minimum salary is missing"
  else if (!minOk) errors.salary_min = "Minimum salary must be a number in naira, e.g. 350000"
  if (v("salary_max") && !maxOk) errors.salary_max = "Maximum salary must be a number in naira, e.g. 500000"
  else if (minOk && maxOk && +max < +min) errors.salary_max = "Maximum salary is less than the minimum"
  if (minOk) values.salary_min = min
  if (maxOk) values.salary_max = max

  if (v("closes_on")) {
    const iso = toIso(v("closes_on"))
    if (!iso) errors.closes_on = `“${v("closes_on")}” isn’t a date (use YYYY-MM-DD)`
    else if (iso <= ANCHOR_DATE) errors.closes_on = "Closing date must be in the future"
    else values.closes_on = iso
  }

  if (!v("about_the_role")) errors.about_the_role = "About the role is missing"
  else if (v("about_the_role").length < 20) errors.about_the_role = "About the role is too short (at least 20 characters)"

  if (v("apply_link") && !URL_OK.test(v("apply_link"))) errors.apply_link = "Apply link must be a web address starting with https://"
  if (v("apply_email") && !EMAIL_OK.test(v("apply_email"))) errors.apply_email = `“${v("apply_email")}” isn’t an email address`

  return { line, values, errors, ok: Object.keys(errors).length === 0 }
}

/** Every problem in a row as sentences, in column order. */
export const problems = (r: CheckedRow) => COLUMNS.map((c) => r.errors[c]).filter(Boolean) as string[]

export interface UploadRow {
  line: number
  values: Values
}

export type CsvResult = { ok: true; rows: UploadRow[]; extra: string[] } | { ok: false; error: string; missing?: string[] }

/** Reads the whole file: checks the header against the template and returns the raw rows (checking comes after, so fixes re-check). */
export function readJobsCsv(text: string): CsvResult {
  const all = parseCsv(text)
  const blank = (r: string[]) => r.every((c) => !c.trim())
  const firstIdx = all.findIndex((r) => !blank(r))
  if (firstIdx < 0) return { ok: false, error: "This file is empty. Fill in the template, one job per row, and upload it again." }
  const header = all[firstIdx].map(key)
  const missing = REQUIRED.filter((c) => !header.includes(c))
  if (missing.length > REQUIRED.length / 2)
    return {
      ok: false,
      error: "This doesn’t look like our template: the first row should be the column names (title, category, employment_type…). Download the template and copy the jobs into it.",
    }
  if (missing.length)
    return {
      ok: false,
      error: `Some of the template’s required columns are missing from the first row. Add ${missing.length === 1 ? "it" : "them"} back, or copy the jobs into a fresh template.`,
      missing: [...missing],
    }
  const extra = all[firstIdx].filter((h, i) => h.trim() && !COLUMNS.includes(header[i] as Column)).map((h) => h.trim())

  const rows: UploadRow[] = []
  for (let i = firstIdx + 1; i < all.length; i++) {
    if (blank(all[i])) continue
    const values = Object.fromEntries(COLUMNS.map((c) => [c, header.includes(c) ? (all[i][header.indexOf(c)] ?? "") : ""])) as Values
    rows.push({ line: i + 1, values })
  }
  if (!rows.length) return { ok: false, error: "The file only has the column names. Add the jobs below them, one per row, and upload it again." }
  if (rows.length > MAX_ROWS) return { ok: false, error: `This file has ${rows.length} jobs. Upload up to ${MAX_ROWS} at a time: split them into smaller files.` }
  return { ok: true, rows, extra }
}

/* ───────────── Turning a checked row into a job ───────────── */

export type Poster = Pick<Draft, "postAs" | "userId" | "employerId">

/** The Draft that "Post a job" would hold for this row, so publishJob posts it exactly as the form would. */
export function toDraft(r: CheckedRow, poster: Poster, publish: Draft["publish"]): Draft {
  const v = r.values
  const link = v.apply_link.trim()
  const email = v.apply_email.trim()
  const fixed = !v.salary_max.trim()
  return {
    ...EMPTY,
    ...poster,
    kind: "professional",
    title: v.title.trim(),
    description: v.about_the_role.trim(),
    category: v.category,
    sub: v.subcategory.trim() || undefined,
    arrangement: v.work_arrangement === "Remote" ? "remote" : v.work_arrangement === "Hybrid" ? "hybrid" : "on_site",
    employment: v.employment_type as Draft["employment"],
    state: v.state,
    experience: v.experience,
    closesOn: toIso(v.closes_on) ?? "",
    min: v.salary_min.trim(),
    max: fixed ? "" : v.salary_max.trim(),
    fixed,
    contact: { message: true, whatsapp: false, phone: false, email: !!email, apply: !!link },
    applyUrl: link,
    emailAddress: email,
    publish,
    promote: false,
  }
}

/* ───────────── Template and reference files ───────────── */

/** The template, with two example jobs built from categories that exist right now so they pass the checks. */
export function templateCsv(cats: JobCategory[]) {
  const open = openCategories(cats)
  const pick = (name: string, i: number) => open.find((c) => c.name === name) ?? open[i % Math.max(open.length, 1)]
  const a = pick("Tech & IT", 0)
  const b = pick("Finance & Admin", 1)
  const rows: string[][] = [
    ["Frontend developer", a?.name ?? "", openSubs(a)[0]?.name ?? "", "Full time", "Hybrid", "Lagos", "3", "400000", "600000", addDays(45), "Build and maintain our customer web app with React. Two days a week in our Yaba office, the rest from home.", "https://example.com.ng/careers/frontend-developer", ""],
    ["Accountant", b?.name ?? "", "", "Full time", "On-site", "FCT (Abuja)", "5", "350000", "", addDays(60), "Keep the books for our Abuja branch, prepare monthly reports and work with our auditors.", "", "careers@example.com.ng"],
  ]
  return [csvLine([...COLUMNS]), ...rows.map(csvLine)].join("\r\n") + "\r\n"
}

/** Every dropdown value, one per line, so the team can check a cell against the list: column, value, and the category it belongs to. */
export function valuesCsv(cats: JobCategory[]) {
  const lines: string[][] = [["column", "value", "belongs_to_category"]]
  const dropdowns: Column[] = ["category", "employment_type", "work_arrangement", "state", "experience"]
  for (const c of dropdowns) for (const o of optionsFor(c, { ...EMPTY_VALUES }, cats) ?? []) lines.push([c, o.value, ""])
  for (const cat of openCategories(cats)) for (const s of openSubs(cat)) lines.push(["subcategory", s.name, cat.name])
  return lines.map(csvLine).join("\r\n") + "\r\n"
}

export const EMPTY_VALUES = Object.fromEntries(COLUMNS.map((c) => [c, ""])) as Values

/** Saves text as a file in the browser. A byte order mark first, so Excel reads the ₦ and accents as UTF-8. */
export function downloadCsv(name: string, text: string) {
  const url = URL.createObjectURL(new Blob(["﻿", text], { type: "text/csv;charset=utf-8" }))
  const a = document.createElement("a")
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
