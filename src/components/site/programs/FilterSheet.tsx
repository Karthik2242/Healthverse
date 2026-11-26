"use client";

import { useId, useState } from "react";
import { IconCancel01 } from "@/components/icons/buy-sheet";
import { IconSearch01 } from "@/components/icons/how-it-works";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";

/**
 * The listing page's filter sheet — Figma "02 Listing Page", opened by the
 * Filters chip.
 *
 * Measured off the frame at 1.84x: the sheet stands 488 tall, its header is
 * 64 with a rule under it, and the rail/options divider falls at x 145. Apply
 * is a Mozaic Button at Large/Primary with isFullWidth, measuring 160x40 at
 * x 168 — the right half of the 328 content box.
 *
 * The type steps at 1280, and the two scales disagree on weight as well as
 * size, so both are taken from their own panel:
 *
 *   chosen rail item   M-Title/S-semibold 12/20  ->  D-Label/S-medium 14/20
 *   option label       M-Body/S-regular   12/20  ->  D-Caption/S-regular 14/20
 *
 * The chosen rail item sits in a row padded 16/8 and is Figma's Blue 700 at
 * both widths — brand-blue-700 (#004fb6), which is what the render samples
 * to on the green channel (77 against 79, where textcolor-blue-600 would be
 * 102) and is already the token on this row's border. There is no
 * textcolor-blue-700 in this project; naming one was why the item rendered
 * grey, since an unknown Tailwind class is simply dropped.
 *
 * The unchosen rail items have no desktop panel, so they do not step.
 *
 * Note the Apply panel reads Mozaic 1.1 (Sep24) where the listing card's Buy
 * Now reads 1.4 (Oct25). The two versions name sizes differently — Large here
 * against xs-2xl there — and both land on 40px, so this uses `md`.
 *
 * WHAT IS REAL AND WHAT IS NOT
 *
 * The tabs, the department list, the search box, the radio selection and
 * Clear All all work, so the sheet can be used. What they do NOT do is filter
 * the listing: the catalogue's three programmes carry no department, so there
 * is nothing for "Maternity" or "Physiotherapy" to match. Apply therefore
 * closes the sheet without changing the list, and the chips above it stay as
 * the design draws them. Giving the catalogue departments is the missing
 * piece, and it is data rather than layout.
 *
 * The Programs and Brands facets' options are both in the frames. Sort By is
 * named in the rail but its contents appear nowhere, so that pane says so
 * rather than being invented.
 *
 * MISSING ASSET: the header's sliders glyph has no export here, the same one
 * the Filters chip wants, so the title stands alone.
 */

type Facet = { name: string; options: string[] };

const FACETS: Facet[] = [
  { name: "Sort By", options: [] },
  {
    name: "Programs",
    options: [
      "All",
      "Fitness",
      "Physiotherapy",
      "Women Wellness",
      "Maternity",
      "Endocrinology Ayush",
    ],
  },
  {
    name: "Brands",
    // Figma's spellings, which differ from the Browse by Brands tiles'
    // artwork ("cult.fit", "FITPASS", "shyft"); the facet is a plain list, so
    // its own wording is what gets used. Philips has a tile on the homepage
    // but no entry here.
    options: ["Cult Fit", "Fit Pass", "Fittr", "MediBuddy", "Fitelo", "Shyft"],
  },
];

export function FilterSheet({ onDismiss }: { onDismiss: () => void }) {
  const titleId = useId();
  const [facet, setFacet] = useState("Programs");
  const [chosen, setChosen] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const active = FACETS.find((f) => f.name === facet) ?? FACETS[1];
  const options = active.options.filter((o) =>
    o.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <BottomSheet
      labelledBy={titleId}
      onDismiss={onDismiss}
      dismissOnOutsideClick
      showHandle={false}
      className="h-[488px]"
    >
      {/* 64px header with a rule under it. */}
      <div className="flex h-16 shrink-0 items-center justify-between px-xl">
        <h2 id={titleId} className="m-title-l-semibold text-textcolor-grey-900-primary">
          Filters
        </h2>
        <button type="button" onClick={onDismiss} aria-label="Close filters">
          <IconCancel01 className="size-6 text-textcolor-grey-900-primary" />
        </button>
      </div>
      <span aria-hidden className="mx-xl h-px shrink-0 bg-gray-light-mode-100" />

      <div className="flex min-h-0 flex-1">
        {/* Rail, 145 wide, with its own rule down the right. */}
        <ul
          role="tablist"
          aria-label="Filter categories"
          className="w-[145px] shrink-0 overflow-y-auto border-r border-gray-light-mode-100"
        >
          {FACETS.map((f) => {
            const on = f.name === facet;
            return (
              <li key={f.name}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setFacet(f.name)}
                  className={`flex w-full items-center px-xl py-md text-left ${
                    on
                      ? "m-title-s-semibold border-r-2 border-brand-blue-700 bg-brand-blue-25 text-brand-blue-700 xl:d-label-s-medium"
                      : "m-body-m-regular text-textcolor-grey-900-primary"
                  }`}
                >
                  {f.name}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="flex min-w-0 flex-1 flex-col gap-xl overflow-y-auto p-xl">
          <label className="flex items-center gap-md rounded-md px-lg py-md inset-ring-1 inset-ring-gray-light-mode-100">
            <IconSearch01 className="size-5 shrink-0 text-brand-blue-600" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              /* Figma shows "Search department" on the Brands tab too. Kept
                 verbatim, and used as the accessible name rather than
                 overridden with "Search brands": an aria-label that does not
                 contain the visible text breaks Label in Name (WCAG 2.5.3)
                 and reads differently from what is on screen. Probably a copy
                 oversight in the file. */
              placeholder="Search department"
              aria-label="Search department"
              className="m-body-m-regular w-full min-w-0 text-textcolor-grey-900-primary outline-none placeholder:text-textcolor-grey-500-disabled"
            />
          </label>

          {active.options.length === 0 ? (
            /* Named in the rail, but its options appear in no frame. */
            <p className="m-body-s-regular text-textcolor-grey-500-disabled">
              [{active.name} options pending]
            </p>
          ) : (
            <ul className="flex flex-col gap-xl">
              {options.map((option) => (
                <li key={option}>
                  <label className="flex items-center gap-lg">
                    <input
                      type="radio"
                      name="department"
                      checked={chosen === option}
                      onChange={() => setChosen(option)}
                      className="size-5 shrink-0 appearance-none rounded-full inset-ring-1 inset-ring-gray-light-mode-100 checked:inset-ring-[6px] checked:inset-ring-brand-blue-600"
                    />
                    <span className="m-body-s-regular text-textcolor-grey-900-primary xl:d-caption-s-regular">
                      {option}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Clear All and Apply, the latter filling the right half of the 328
          content box exactly as Figma places it at x 168. */}
      <span aria-hidden className="h-px shrink-0 bg-gray-light-mode-100" />
      <div className="flex shrink-0 items-center gap-xl px-xl pt-lg">
        <button
          type="button"
          onClick={() => {
            setChosen(null);
            setQuery("");
          }}
          className="m-title-l-semibold flex-1 text-left text-textcolor-grey-900-primary"
        >
          Clear All
        </button>
        <div className="w-[160px] shrink-0">
          <Button label="Apply" fullWidth onClick={onDismiss} />
        </div>
      </div>
    </BottomSheet>
  );
}
