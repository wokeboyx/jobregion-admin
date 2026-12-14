import { createElement, type ReactElement, type Ref, type SVGProps } from "react"

import { cn } from "@/lib/utils"

/** The props the app used from lucide-react, so icons swap in without touching call sites. */
export type IconProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  size?: number | string
  /** In lucide's 24px units (default 2), so existing `strokeWidth` values keep the same visual weight. */
  strokeWidth?: number | string
  ref?: Ref<SVGSVGElement>
}

export type IconComponent = ((props: IconProps) => ReactElement) & { displayName?: string }

/**
 * Builds a Streamline Core Duo icon. Lines take `currentColor`; the duo tint is the svg's `fill` (set to
 * `--icon-duo` in index.css), so `fill-*` classes still fill an icon, as they did with lucide.
 */
export function createIcon(name: string, viewBox: number, body: string): IconComponent {
  const origin = (14 - viewBox) / 2
  function Icon({ size = 24, strokeWidth = 2, className, ...props }: IconProps) {
    const labelled = props["aria-label"] || props["aria-labelledby"]
    return createElement("svg", {
      xmlns: "http://www.w3.org/2000/svg",
      width: size,
      height: size,
      viewBox: `${origin} ${origin} ${viewBox} ${viewBox}`,
      strokeWidth: (Number(strokeWidth) * viewBox) / 24,
      "aria-hidden": labelled ? undefined : true,
      role: labelled ? "img" : undefined,
      ...props,
      className: cn("sl-icon", className),
      dangerouslySetInnerHTML: { __html: body },
    })
  }
  Icon.displayName = name
  return Icon
}
