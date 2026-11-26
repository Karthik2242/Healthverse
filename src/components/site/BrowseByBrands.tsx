import Image from "next/image";
import { MediBuddyLogo } from "@/components/brand/logos";

type Brand = {
  name: string;
  /** Exported logo, sized to its Figma slot. MediBuddy is the exception —
      it renders the official inline mark instead of a raster. */
  logo?: { src: string; width: number; height: number };
};

/* Order matches the Figma frame. The layer names in the file are stale
   placeholders (several tiles are still called "fitpass"/"fitelo"), so this
   list follows the rendered artwork, not the layer names. */
const BRANDS: Brand[] = [
  { name: "cult.fit", logo: { src: "/brands/cultfit.webp", width: 69, height: 26 } },
  { name: "FITPASS", logo: { src: "/brands/fitpass.webp", width: 103, height: 16 } },
  { name: "FITTR", logo: { src: "/brands/fittr.webp", width: 80, height: 14 } },
  { name: "MediBuddy" },
  { name: "Fitelo", logo: { src: "/brands/fitelo.webp", width: 65, height: 16 } },
  { name: "shyft", logo: { src: "/brands/shyft.webp", width: 45, height: 18 } },
  { name: "PHILIPS", logo: { src: "/brands/philips.webp", width: 76, height: 14 } },
];

/**
 * How much larger the desktop tile is than the mobile one.
 *
 * Figma's desktop tile measures 180.94 x 64.13, which is the mobile 158 x 56
 * multiplied by 1.14519 on both axes — the two land on those figures to four
 * decimal places, so the desktop tiles are the mobile ones scaled, not a
 * separately drawn size. The logos scale with them: FITTR's mark measures
 * 89.8 x 15.1 against its mobile 80 x 14, which is this factor within the
 * noise of reading a 15px logo off a 1.26x render.
 *
 * Applied rather than hardcoding a second set of seven logo sizes, so the
 * relationship stays visible and one list remains the source of truth.
 */
const XL_SCALE = 180.94 / 158; // 1.14519 — and 56 * this is 64.13

const px = (n: number) => `${Math.round(n * 100) / 100}px`;

/** Browse by Brands — Figma node 1050:6778; desktop tiles measured at 1280. */
export function BrowseByBrands() {
  return (
    <section
      aria-labelledby="browse-by-brands"
      className="flex flex-col gap-xl pt-3xl"
    >
      <h2
        id="browse-by-brands"
        className="m-title-l-semibold text-textcolor-grey-900-primary"
      >
        Browse by Brands
      </h2>

      {/* Two 158px tiles plus a 12px gap fill the 328px grid exactly, so
          wrapping reproduces the design's four rows without hardcoding them —
          the seventh tile falls onto its own row.

          The same holds at 1280: five 180.94 tiles and four 24px gaps come to
          1000.7 in the 1152 content box, while six would need 1205.6, so the
          row breaks after five and the last two wrap, exactly as the design
          shows. Neither count is written down anywhere. */}
      <ul className="flex flex-wrap gap-lg xl:gap-3xl">
        {BRANDS.map((brand) => (
          <li
            key={brand.name}
            className="flex h-14 w-[158px] items-center justify-center rounded-md bg-base-white shadow-elevation-1 inset-ring-1 inset-ring-gray-cool-50 xl:h-[64.13px] xl:w-[180.94px]"
          >
            {brand.logo ? (
              <Image
                src={brand.logo.src}
                alt={brand.name}
                width={brand.logo.width}
                height={brand.logo.height}
                sizes={`(min-width: 1280px) ${px(brand.logo.width * XL_SCALE)}, ${brand.logo.width}px`}
                /* Sized through variables rather than `style`, which a
                   breakpoint cannot override: an inline width beats any
                   utility, so `xl:w-*` would silently do nothing. */
                style={
                  {
                    "--logo-w": px(brand.logo.width),
                    "--logo-h": px(brand.logo.height),
                    "--logo-w-xl": px(brand.logo.width * XL_SCALE),
                    "--logo-h-xl": px(brand.logo.height * XL_SCALE),
                  } as React.CSSProperties
                }
                className="h-(--logo-h) w-(--logo-w) xl:h-(--logo-h-xl) xl:w-(--logo-w-xl)"
              />
            ) : (
              /* MediBuddy's own mark comes from the design system's official
                 SVG, never a re-export. Width only — the viewBox sets height. */
              <MediBuddyLogo className="w-[125px] xl:w-[143.15px]" />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
