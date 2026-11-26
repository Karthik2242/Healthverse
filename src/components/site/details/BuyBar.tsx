"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { UserDetailsSheet } from "./UserDetailsSheet";
import type { ProgramDetails } from "@/components/site/programs/catalog";

type Buy = NonNullable<ProgramDetails["buy"]>;

/**
 * Sticky activation note and buy bar — Figma node 1172:28921, 360x136.
 *
 * In the Figma frame this sits over the end of the scrolling content; here it
 * is sticky, and the page reserves matching bottom padding so the last
 * element can scroll clear of it.
 */
export function BuyBar({ buy, slug }: { buy: Buy; slug: string }) {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <>
      <div className="sticky bottom-0 z-10 w-full">
        {/* One paragraph with an inline bold run, not a flex row — as a flex
          container the label becomes its own item and wraps on its own.

          12px, not the 10px this used to be. The Mobile scale's only 12px
          styles are M-Title/S at 12/20, so the line height comes up from 16
          with the size; there is no 12/16 to step to. The copy now wraps to
          three lines instead of two, taking the strip from 56 to 84 and the
          whole sticky block to 168 — which is why the page below reserves
          176 rather than 160. */}
        <p className="m-title-s-medium rounded-tl-xl rounded-tr-xl bg-gray-light-mode-50 p-lg text-textcolor-grey-700-secondary">
          <span className="m-title-s-semibold">Please note:</span> It may take
          3-4 working days post payment for plan to get activated. We&rsquo;ll
          notify you once it&rsquo;s activated
        </p>

        {/* Two shadows in one declaration. The inset line is the top stroke,
          which Figma draws inside the 80px frame — as a `border-t` it would
          push the bar to 137px. The second is Figma's drop shadow, given
          there as a filter (0 1px 0.5px / 0 2px 2px); a filter's blur is half
          a box-shadow's for the same result, so that is Shadow/Elevation 1. */}
        <div className="flex w-full flex-col justify-center bg-base-white px-xl py-lg shadow-[inset_0_1px_0_0_var(--color-gray-light-mode-50),var(--shadow-elevation-1)]">
          <div className="flex w-full items-center justify-between py-md">
            {/* One figure under a label, where this used to show a struck
                price and a discount chip. "Total Amount" measures 14px
                regular and the figure 16px semibold off the design. */}
            <div className="flex flex-col justify-center">
              <p className="m-body-m-regular text-textcolor-grey-900-primary">
                Total Amount
              </p>
              <p className="m-title-l-semibold text-textcolor-grey-900-primary">
                ₹{buy.total}
              </p>
            </div>

            <Button label="Buy Now" onClick={() => setSheetOpen(true)} />
          </div>
        </div>
      </div>

      {sheetOpen && (
        <UserDetailsSheet slug={slug} onDismiss={() => setSheetOpen(false)} />
      )}
    </>
  );
}
