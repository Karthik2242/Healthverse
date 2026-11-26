import Link from "next/link";
import { ProgramCard } from "@/components/site/programs/ProgramCard";
import { PROGRAMS } from "@/components/site/programs/catalog";

/** Featured Programs — Figma node 1050:6683; the card list is 1050:6689. */
export function FeaturedPrograms() {
  return (
    <section
      aria-labelledby="featured-programs"
      className="flex flex-col gap-xl pt-4xl"
    >
      <h2
        id="featured-programs"
        className="m-title-l-semibold text-textcolor-grey-900-primary"
      >
        Featured Programs
      </h2>

      {/* See All is nested out of the card list so the list alone can become
          a grid at 1280. Below that this is the same 16px rhythm as before:
          outer gap between the list and See All matches the gap inside it. */}
      <div className="flex flex-col gap-xl xl:gap-3xl">
        {/* 1280 homepage: three columns, 24px apart. That is the content box
            exactly — 3 x 368 + 2 x 24 = 1152 — which is how the 24 was
            recovered, the design's own gutter measuring 24.9. */}
        <div className="flex flex-col gap-xl xl:grid xl:grid-cols-3 xl:gap-3xl">
          {PROGRAMS.map(({ slug, card }) => (
            <ProgramCard key={slug} {...card} slug={slug} />
          ))}
        </div>

        {/* Inset ring rather than a border, so the button stays 44px tall —
            Figma draws its stroke inside the frame.

            Centred rather than full-width at 1280, which is where the design
            puts it; its desktop height is not specified anywhere in the
            screenshots, so it keeps the mobile metrics. */}
        <Link
          href="/programs"
          className="flex w-full items-center justify-center gap-sm rounded-md bg-button-secondary-bg px-xl py-[10px] shadow-xs inset-ring-1 inset-ring-button-secondary-border xl:mx-auto xl:w-auto"
        >
          <span className="body-s-semibold px-xxs text-button-secondary-fg">
            See All
          </span>
        </Link>
      </div>
    </section>
  );
}
