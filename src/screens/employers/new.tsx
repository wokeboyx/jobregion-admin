import { useRef, useState, type FormEvent, type ReactNode } from "react"
import { Link, useNavigate } from "react-router-dom"
import { ImagePlus, MapPin, Users } from "@/components/icons"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SelectMenu } from "@/components/ui/select-menu"
import { PageHeader } from "@/components/page-header"
import { COMPANY_SIZES, INDUSTRIES, domainOf, handleError, handleFrom, type EmployerLogo as Logo } from "@/lib/employers-data"
import { EmployerLogo, EmployerName, HandleInput, Labelled, ManagementBadge } from "./parts"
import { textareaClass } from "./styles"
import { employerActions, isHandleTaken } from "./store"

const isUrl = (s: string) => !s.trim() || /^https?:\/\/[^\s/.]+\.[^\s]+$/i.test(s.trim())

function Group({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="border-t border-border py-8 first:border-t-0 first:pt-0">
      <h2 className="heading-subsection">{title}</h2>
      <p className="mt-1 text-body2 text-muted-foreground">{description}</p>
      <div className="mt-6 space-y-5">{children}</div>
    </section>
  )
}

/** Create a company page that the Jobs Region team runs until the employer takes it over. */
function NewEmployerPage() {
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState("")
  const [handle, setHandle] = useState("")
  const [handleEdited, setHandleEdited] = useState(false)
  const [logo, setLogo] = useState<Logo | undefined>()
  const [industry, setIndustry] = useState("")
  const [size, setSize] = useState("")
  const [headquarters, setHeadquarters] = useState("")
  const [website, setWebsite] = useState("")
  const [about, setAbout] = useState("")
  const [careersUrl, setCareersUrl] = useState("")
  const [tried, setTried] = useState(false)

  const shownHandle = handleEdited ? handle : handleFrom(name)
  const errors = {
    name: !name.trim() ? "Add the company's name" : undefined,
    handle: handleError(shownHandle, (h) => isHandleTaken(h)),
    industry: !industry ? "Choose an industry" : undefined,
    website: !website.trim() ? "Add the company's website" : !isUrl(website) ? "Use a full link, like https://www.mtn.ng" : undefined,
    careersUrl: !isUrl(careersUrl) ? "Use a full link, like https://www.mtn.ng/careers" : undefined,
  }
  const show = (k: keyof typeof errors) => (tried || (k === "handle" && shownHandle) ? errors[k] : undefined)
  const careersOffSite = careersUrl.trim() && website.trim() && domainOf(careersUrl) && !domainOf(careersUrl).endsWith(domainOf(website))

  const pickLogo = (file?: File) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setLogo({ kind: "image", src: String(reader.result) })
    reader.readAsDataURL(file)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    const id = employerActions.create({
      name: name.trim(),
      handle: shownHandle,
      logo,
      industry,
      size: size || COMPANY_SIZES[0],
      headquarters: headquarters.trim(),
      website: website.trim(),
      careersUrl: careersUrl.trim() || undefined,
      about: about.trim(),
    })
    navigate(`/employers/${id}`)
  }

  const preview = { name: name.trim() || "Company name", logo, verified: true }

  return (
    <div>
      <PageHeader
        title="Create employer"
        description="For a company that isn't on Jobs Region yet. The Jobs Region team runs the hiring profile and posts its jobs until you hand it to the employer."
        back={{ to: "/employers", label: "Back to employers" }}
      />

      <form onSubmit={submit} noValidate className="grid max-w-6xl grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_360px] xl:gap-20">
        <div className="min-w-0">
          <Group title="The basics" description="How the company shows on Jobs Region and at its own link.">
            <Labelled label="Logo" hint="A square PNG or JPG, at least 200 × 200. Leave it for now and we show their initials.">
              <div className="flex items-center gap-4">
                <EmployerLogo page={preview} size="md" />
                <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={(e) => pickLogo(e.target.files?.[0])} />
                <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
                  <ImagePlus />
                  {logo ? "Change logo" : "Upload logo"}
                </Button>
                {logo && (
                  <button type="button" onClick={() => setLogo(undefined)} className="text-body2 font-semibold text-foreground underline underline-offset-2">
                    Remove
                  </button>
                )}
              </div>
            </Labelled>
            <Labelled label="Company name" htmlFor="emp-name" error={show("name")}>
              <Input id="emp-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. MTN Nigeria" autoFocus />
            </Labelled>
            <Labelled
              label="Handle"
              htmlFor="emp-handle"
              error={show("handle")}
              hint="Lowercase letters and numbers. It's the profile's link, so pick the name people know them by."
            >
              <HandleInput
                id="emp-handle"
                value={shownHandle}
                invalid={!!show("handle")}
                onChange={(v) => {
                  setHandleEdited(true)
                  setHandle(v)
                }}
              />
            </Labelled>
          </Group>

          <Group title="About the company" description="Shown on the profile's About section.">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Labelled label="Industry" error={show("industry")}>
                <SelectMenu variant="field" aria-label="Industry" value={industry} onChange={setIndustry} placeholder="Choose" options={INDUSTRIES} invalid={!!show("industry")} />
              </Labelled>
              <Labelled label="Company size">
                <SelectMenu variant="field" aria-label="Company size" value={size} onChange={setSize} placeholder="Choose" options={COMPANY_SIZES} />
              </Labelled>
            </div>
            <Labelled label="Headquarters" htmlFor="emp-hq">
              <Input id="emp-hq" value={headquarters} onChange={(e) => setHeadquarters(e.target.value)} placeholder="e.g. Ikoyi, Lagos" />
            </Labelled>
            <Labelled label="Website" htmlFor="emp-web" error={show("website")} hint="We check staff emails against it when you hand the profile off.">
              <Input id="emp-web" type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://www.mtn.ng" />
            </Labelled>
            <Labelled label="About" htmlFor="emp-about" hint={`${about.length}/600`}>
              <textarea
                id="emp-about"
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                maxLength={600}
                placeholder="What the company does, where it works and who it hires"
                className={textareaClass}
              />
            </Labelled>
          </Group>

          <Group title="Where its jobs come from" description="The team copies new roles from here and posts them on the profile.">
            <Labelled
              label="Careers page"
              htmlFor="emp-careers"
              error={show("careersUrl")}
              warning={careersOffSite ? `This isn't on ${domainOf(website)}. Fine for job boards like Workday or Greenhouse; check it's really theirs.` : undefined}
              hint="Optional. Applicants are sent here to apply."
            >
              <Input id="emp-careers" type="url" value={careersUrl} onChange={(e) => setCareersUrl(e.target.value)} placeholder="https://www.mtn.ng/careers" />
            </Labelled>
          </Group>

          <div className="flex items-center justify-between gap-4 border-t border-border pt-6">
            <Link to="/employers" className="-mx-2 rounded-md px-2 py-1.5 text-body1 font-semibold text-foreground underline underline-offset-2 hover:bg-muted">
              Cancel
            </Link>
            <Button type="submit" size="lg">
              Create employer
            </Button>
          </div>
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <p className="mb-3 text-body2 font-semibold text-muted-foreground">How it shows in the app</p>
          <div className="rounded-3xl bg-card p-6 shadow-[0_6px_16px_rgb(0_0_0/0.12)]">
            <EmployerLogo page={preview} size="lg" />
            <EmployerName page={preview} className="heading-section mt-4" />
            <p className="text-body2 text-muted-foreground">jobsregion.com/{shownHandle || "handle"}</p>
            <ManagementBadge management="managed" className="mt-3" />
            <div className="mt-5 space-y-2 border-t border-border pt-5 text-body2 text-foreground">
              <p className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0" />
                {headquarters.trim() || "Headquarters"}
              </p>
              <p className="flex items-center gap-2">
                <Users className="size-4 shrink-0" />
                {size || "Company size"}
                {industry && ` · ${industry}`}
              </p>
            </div>
          </div>
          <p className="mt-4 text-body2 text-muted-foreground">
            Visitors see the profile is run by Jobs Region for the employer. Once their staff take it over, the badge goes and it shows as a verified business.
          </p>
        </aside>
      </form>
    </div>
  )
}

export default NewEmployerPage
