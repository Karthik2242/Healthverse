import Link from "next/link";

/**
 * Mozaic Button — the design system component, as Figma's properties panel
 * describes it: Size, Hierarchy, Icon, State, Icon leading/trailing, Label.
 *
 * Only `md` and `xl`, in `primary`, are implemented — the combinations the
 * screens built so far specify. Figma's own note on the component reads "for
 * mobile - xs to md (use md for main CTAs) for desktop - lg to 2xl", so the
 * other sizes exist; they are deliberately not guessed at here, and the union
 * types below are the full set so reaching for one is a type error until its
 * measurements arrive rather than a silent fallback.
 *
 * Measured against the listing card's nodes:
 *   md  95x40  — 16 (px-xl)  + ~63 label + 16; 8 + 2 + 20 + 2 + 8
 *   xl  112x48 — 20 (px-2xl) + ~72 label + 20; 12 + 24 + 12
 * Both use radius-md: the xl node's corner profile measures 6.5-9, which at
 * the render's scale cannot be told apart from the 8 that md uses.
 */

type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
type ButtonHierarchy = "primary" | "secondary" | "tertiary";

const SIZES: Partial<Record<ButtonSize, string>> = {
  md: "px-xl py-md rounded-md",
  xl: "px-2xl py-lg rounded-md",
};

const LABEL_SIZES: Partial<Record<ButtonSize, string>> = {
  md: "m-title-m-semibold py-xxs",
  xl: "d-title-s-semibold",
};

/* The same two as xl: variants, so one element can step up at the breakpoint
   instead of rendering a hidden twin per size. `xl:py-none` cancels md's
   extra 2px, which xl's taller line-height does not need. */
const SIZES_AT_XL: Partial<Record<ButtonSize, string>> = {
  md: "xl:px-xl xl:py-md",
  xl: "xl:px-2xl xl:py-lg",
};

const LABEL_SIZES_AT_XL: Partial<Record<ButtonSize, string>> = {
  md: "xl:m-title-m-semibold xl:py-xxs",
  xl: "xl:d-title-s-semibold xl:py-none",
};

const HIERARCHIES: Partial<Record<ButtonHierarchy, string>> = {
  primary: "bg-brand-blue-600 text-base-white shadow-xs",
};

export type ButtonProps = {
  label: string;
  /** Renders a link instead of a button, for a CTA that navigates. */
  href?: string;
  /** Figma's `isFullWidth`: fills its slot instead of hugging its label. */
  fullWidth?: boolean;
  size?: ButtonSize;
  /** Size from the xl breakpoint (1280) up, when it differs from `size`. */
  xlSize?: ButtonSize;
  hierarchy?: ButtonHierarchy;
  className?: string;
} & Omit<React.ComponentPropsWithoutRef<"button">, "children" | "className">;

export function Button({
  label,
  href,
  fullWidth = false,
  size = "md",
  xlSize,
  hierarchy = "primary",
  className = "",
  type = "button",
  ...rest
}: ButtonProps) {
  const tone = HIERARCHIES[hierarchy];

  if (!SIZES[size] || !LABEL_SIZES[size] || !tone) {
    throw new Error(
      `Button: ${hierarchy}/${size} is not in the design system yet — ` +
        "add its measurements from Figma rather than falling back to another size.",
    );
  }
  if (xlSize && !SIZES_AT_XL[xlSize]) {
    throw new Error(`Button: no xl: variant for size ${xlSize}.`);
  }

  const box = [SIZES[size], xlSize && SIZES_AT_XL[xlSize]].filter(Boolean).join(" ");
  const labelStyle = [LABEL_SIZES[size], xlSize && LABEL_SIZES_AT_XL[xlSize]]
    .filter(Boolean)
    .join(" ");

  const classes = `flex items-center justify-center gap-sm ${
    fullWidth ? "w-full" : "shrink-0"
  } ${box} ${tone} ${className}`;
  const inner = <span className={labelStyle}>{label}</span>;

  /* A CTA that navigates has to be a link, not a button with an onClick:
     middle-click, cmd-click and "open in new tab" all have to work, and a
     button gives none of them. */
  if (href) {
    return (
      <Link href={href} className={classes} aria-label={rest["aria-label"]}>
        {inner}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} {...rest}>
      {inner}
    </button>
  );
}
