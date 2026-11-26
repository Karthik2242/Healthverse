"use client";

import { useState } from "react";
import { IconCancel01 } from "@/components/icons/buy-sheet";
import { IconChevronDown } from "@/components/icons/faq";
import { FilterSheet } from "./FilterSheet";

/**
 * The listing page's filter chips — Figma "02 Listing Page".
 *
 * The leading chip opens the filter sheet; the rest toggle. A chosen chip
 * carries the dismiss cross and is removed by pressing it, which is what the
 * cross is for; pressing an unchosen one takes it back on.
 *
 * Toggling does NOT filter the list, because the catalogue's programmes carry
 * no department or brand for a facet to match — see FilterSheet. The count in
 * "Filters (1)" is Figma's and is left alone: the frame shows two chips
 * carrying crosses beside it, so it is plainly not counting them.
 *
 * Measured off the frame at 2.3x: the row gaps 8, the chips are 32 tall and
 * hug their content, and the first sits on the page's own 16px gutter. The
 * "Filters" chip's panel gives the rest — padding 12/8, radius 64,
 * Brand-Blue/25 on a 1px inside Brand-Blue/200, Shadow/Elevation 1 — and its
 * 111 width checks out against the 110 measured.
 *
 * The unselected chip's colours are sampled rather than given: #ECEEEE on
 * white, which is gray-cool-50, the same ring the brand tiles use.
 *
 * MISSING ASSET: the "Filters" chip leads with a sliders glyph that has no
 * export in this project, so it is omitted rather than swapped for something
 * close — which makes the chip narrower than 111. The trailing caret uses the
 * existing IconChevronDown; the design draws a filled triangle, so that one is
 * a near-match rather than the real thing.
 */

type Chip = {
  label: string;
  /** The leading chip opens the filter drawer, so it gets a caret and does
      not take part in selection. */
  caret?: boolean;
};

const CHIPS: Chip[] = [
  { label: "Filters (1)", caret: true },
  { label: "Programs" },
  { label: "All" },
  { label: "Fitness" },
  { label: "Physiotherapy" },
  { label: "Maternity" },
];

/* The state the frame is drawn in: two facets chosen, one still on offer.
   Clicking toggles, so a chosen chip can be clicked off again. */
const INITIALLY_SELECTED = ["Programs", "All"];

/* 32 tall, hugging, fully rounded, with Figma's 12/8 padding and 8 gap. */
const CHIP_BASE =
  "m-label-s-medium flex h-8 shrink-0 items-center gap-md rounded-full px-lg shadow-elevation-1 inset-ring-1 xl:h-10 xl:d-label-s-medium";
const CHIP_ON = "bg-brand-blue-25 text-textcolor-grey-900-primary inset-ring-brand-blue-200";
const CHIP_OFF = "bg-base-white text-textcolor-grey-900-primary inset-ring-gray-cool-50";

export function ProgramFilters() {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>(INITIALLY_SELECTED);

  const toggle = (label: string) =>
    setSelected((current) =>
      current.includes(label)
        ? current.filter((l) => l !== label)
        : [...current, label],
    );

  return (
    <>
      {/* Scrolls sideways and bleeds through the page's right gutter, so the
          last chip runs off the frame edge as the design shows. */}
      <div
        className="-mr-xl flex gap-md overflow-x-auto pr-xl [scrollbar-width:none] xl:mr-none xl:pr-none [&::-webkit-scrollbar]:hidden"
        role="group"
        aria-label="Filters"
      >
      {CHIPS.map((chip) => {
        const on = chip.caret || selected.includes(chip.label);
        return (
          <button
            key={chip.label}
            type="button"
            onClick={
              chip.caret ? () => setSheetOpen(true) : () => toggle(chip.label)
            }
            aria-haspopup={chip.caret ? "dialog" : undefined}
            aria-expanded={chip.caret ? sheetOpen : undefined}
            /* Not aria-selected: these are toggles, not options in a
               listbox, and a chosen one is removed by pressing it again. */
            aria-pressed={chip.caret ? undefined : on}
            className={`${CHIP_BASE} ${on ? CHIP_ON : CHIP_OFF}`}
          >
            {chip.label}
            {chip.caret && <IconChevronDown className="size-4 shrink-0" />}
            {!chip.caret && on && <IconCancel01 className="size-4 shrink-0" />}
          </button>
        );
      })}
      </div>

      {sheetOpen && <FilterSheet onDismiss={() => setSheetOpen(false)} />}
    </>
  );
}
