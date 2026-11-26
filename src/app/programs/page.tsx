import { DetailsHeader } from "@/components/site/details/DetailsHeader";
import { ProgramCard } from "@/components/site/programs/ProgramCard";
import { ProgramFilters } from "@/components/site/programs/ProgramFilters";
import { PROGRAMS } from "@/components/site/programs/catalog";

/**
 * All Programs — Figma "02 Listing Page", 360x780. Reached from the
 * homepage's See All.
 *
 * The top bar is DetailsHeader: the same 48px row the details page uses, with
 * "All Programs" in place of the programme name and without the call icon.
 *
 * PLACEHOLDER CONTENT. The frame repeats one card three times — "Essential
 * Maternity Care", Rs 4,000, on an in-house MediBuddy banner — which is a
 * programme this project has neither data nor artwork for, and repeating a
 * single card three times is how a designer fills a list rather than a real
 * listing. The catalogue's three programmes are rendered instead, so the page
 * shows real cards; swap in the maternity data once it and its banner exist.
 */
export default function AllProgramsPage() {
  return (
    <>
      <DetailsHeader title="All Programs" showCall={false} />

      <main className="flex flex-col gap-xl px-xl pt-xl pb-4xl xl:px-none">
        <ProgramFilters />

        {/* Three columns at 1280, the same 3 x 368 + 2 x 24 = 1152 grid the
            homepage's Featured Programs uses — measured here too, at 462px
            cards and 31.5px gaps against a 1.255 scale. */}
        <ul className="flex flex-col gap-xl xl:grid xl:grid-cols-3 xl:gap-3xl">
          {PROGRAMS.map(({ slug, card }) => (
            <li key={slug}>
              <ProgramCard {...card} slug={slug} />
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
