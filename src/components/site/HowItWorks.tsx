import type { IconProps } from "@/components/icons/how-it-works";
import {
  IconCouponPercent,
  IconInvoice01,
  IconSearch01,
} from "@/components/icons/how-it-works";
import { STEP_PATTERN } from "@/components/site/how-it-works/constants";

type Step = {
  label: string;
  description: string;
  Icon: (props: IconProps) => React.JSX.Element;
  /** Describes the glyph for assistive tech, since the label is just "STEP n". */
  iconLabel: string;
};

const STEPS: Step[] = [
  {
    label: "STEP 1",
    description: "Select city to view offers near you",
    Icon: IconSearch01,
    iconLabel: "Search",
  },
  {
    label: "STEP 2",
    description: "Choose from the best of the best offers",
    Icon: IconCouponPercent,
    iconLabel: "Offers",
  },
  {
    label: "STEP 3",
    description: "Pay and start your fitness journey",
    Icon: IconInvoice01,
    iconLabel: "Pay",
  },
];

/* Desktop tile width, measured at 1280: the description's 236 Fill plus the
   16px padding either side. The tile then hugs to 122 — 16 + 32 icon + 16 gap
   + 20 + 2 + 20 + 16 — which is what the render measures (268 x 122). */
const TILE_W_XL = 268;

/* The motif hangs one pixel past the card's right edge and is clipped: on
   mobile its left 29 plus width 74 comes to 103 against a 102px card. The
   same overhang at 268 puts it at 195.

   Its SIZE is unverified. Figma's render suggests a wider motif on desktop —
   about 102px of it is visible where this asset shows 73 — but the squares
   are so close to white that a 1.276x screenshot cannot separate "scaled up"
   from "two squares read as one". The asset is kept at its true size rather
   than scaled by a guessed factor; a desktop export would settle it. */
const MOTIF_OVERHANG = 1;

/** How It Works — Figma node 1050:6818; desktop tiles measured at 1280. */
export function HowItWorks() {
  return (
    <section
      aria-labelledby="how-it-works"
      className="flex flex-col gap-xl pt-4xl"
    >
      <h2
        id="how-it-works"
        className="m-title-l-semibold text-textcolor-grey-900-primary"
      >
        How It Works
      </h2>

      {/* The row is 330px against a 328px content box, so it runs 2px past
          the right gutter — matching the Figma frame, where the steps sit at
          x=16 with a 14px right margin. */}
      <ol className="flex items-stretch gap-lg">
        {STEPS.map(({ label, description, Icon, iconLabel }) => (
          <li
            key={label}
            /* Inset ring, not a border: Figma draws the stroke inside the
               frame, so a border would eat 2px of the 102px box and wrap the
               description onto an extra line. */
            className="relative flex w-[102px] shrink-0 flex-col gap-xl overflow-clip rounded-md px-md py-lg inset-ring-1 inset-ring-creatives-banners-cyan-surface xl:w-[268px] xl:p-xl"
          >
            <span
              aria-hidden
              /* `left` rides a variable so the breakpoint can move it; an
                 inline left would beat any `xl:` utility outright. */
              className="absolute left-(--motif-left) bg-no-repeat xl:left-(--motif-left-xl)"
              style={
                {
                  "--motif-left": `${STEP_PATTERN.left}px`,
                  "--motif-left-xl": `${TILE_W_XL - STEP_PATTERN.width + MOTIF_OVERHANG}px`,
                  top: `${STEP_PATTERN.top}px`,
                  width: `${STEP_PATTERN.width}px`,
                  height: `${STEP_PATTERN.height}px`,
                  backgroundImage: `url(${STEP_PATTERN.src})`,
                  backgroundSize: `${STEP_PATTERN.width}px ${STEP_PATTERN.height}px`,
                } as React.CSSProperties
              }
            />

            <Icon
              className="relative size-8 shrink-0 text-creatives-banners-cyan-tag"
              label={iconLabel}
            />

            <span className="relative flex flex-col gap-xxs">
              <span className="m-label-s-medium text-textcolor-grey-500-disabled xl:d-caption-s-regular">
                {label}
              </span>
              <span className="m-body-s-regular text-textcolor-grey-900-primary xl:d-label-s-medium">
                {description}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
