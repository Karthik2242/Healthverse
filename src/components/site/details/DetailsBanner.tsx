import Image from "next/image";
import type { ProgramDetails } from "@/components/site/programs/catalog";

/**
 * The details page banner, art-directed between the two frames.
 *
 * The 360 artwork is 328x112 (aspect 2.93) and the 1280 one is 1152x225
 * (5.12), so this is not one image at two sizes — they are different
 * compositions and neither can be derived from the other by scaling. That is
 * why it is a `<picture>` rather than a responsive `<Image>`: `sizes` picks a
 * resolution, it cannot pick a crop.
 *
 * `<picture>` also fetches exactly one of them. Two `<Image>`s hidden by CSS
 * would both be fetched — a hidden `priority` image is still eager — which
 * would put an unused 31KB on the critical path of every phone load.
 *
 * The mobile asset keeps next/image's optimisation; the desktop `<source>`
 * serves its file directly, which costs little at 31KB and buys the correct
 * crop. Both boxes are sized in CSS, so swapping between aspect ratios at the
 * breakpoint shifts nothing.
 *
 * The two assets differ in how they end: the mobile one fills outside its 8px
 * radius with white and needs clipping, while this desktop one carries a ~25px
 * radius as real transparency. `rounded-md` is kept for the mobile case and is
 * a no-op on desktop, where everything it would clip is already transparent.
 */
export function DetailsBanner({ details }: { details: ProgramDetails }) {
  const { banner, bannerWeb } = details;

  const img = (
    <Image
      src={banner.src}
      alt={banner.alt}
      width={984}
      height={336}
      sizes="328px"
      /* `loading="eager"` rather than `priority`. Both keep the banner off
         the lazy queue, but `priority` also emits a <link rel="preload"> for
         this mobile variant, and that preload fires even when the desktop
         <source> is the one that wins — fetching both files. The <img> sits
         near the top of the server-rendered HTML, so the preload scanner
         finds it immediately and the preload buys little anyway. */
      loading="eager"
      className="h-28 w-[328px] rounded-md object-cover xl:h-[225px] xl:w-[1152px]"
    />
  );

  /* Without a desktop export the mobile artwork is all there is, and it has
     to be cropped to reach 1152x225 — 43% off its height. Programmes still
     waiting for theirs render that way rather than not scaling at all. */
  if (!bannerWeb) return img;

  return (
    <picture>
      <source media="(min-width: 1280px)" srcSet={bannerWeb.src} />
      {img}
    </picture>
  );
}
