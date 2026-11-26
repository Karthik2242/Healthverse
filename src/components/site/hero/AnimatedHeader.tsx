import { IconArrowLeft02, IconLocation06 } from "@/components/icons/header";
import {
  BACKGROUND,
  FRAME_HEIGHT,
  HERO_WORD,
  PROOFS,
  RING,
  TAG_ROTATION,
  TAGS,
  WEB_FRAME_HEIGHT,
  WEB_HERO_WORD,
  WEB_PROOFS,
  WEB_RING,
  WEB_TAGS,
  type HeroProof,
  type HeroTag,
} from "./heroSpec";

type AnimatedHeaderProps = {
  /** City shown beside the location pin. */
  location?: string;
  /** When given, the location becomes a button that reopens the city sheet. */
  onSelectLocation?: () => void;
};

/** Figma binds each tag to a different 100-step. */
const TAG_BACKGROUND: Record<string, string> = {
  "yellow-100": "bg-yellow-100",
  "success-100": "bg-success-100",
  "warning-100": "bg-warning-100",
  "pink-100": "bg-pink-100",
};

type RingSpec = {
  readonly left: number;
  readonly top: number;
  readonly size: number;
  readonly outer: { readonly r: number; readonly width: number; readonly opacity: number };
  readonly inner: { readonly r: number; readonly width: number; readonly opacity: number };
  readonly dot: {
    readonly cx: number;
    readonly cy: number;
    readonly r: number;
    readonly opacity: number;
  };
};

type WordSpec = {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly text: string;
  readonly shadow: string;
};

type Artwork = {
  ring: RingSpec;
  tags: readonly HeroTag[];
  word: WordSpec;
  proofs: readonly HeroProof[];
  /** Type styles differ between the frames; geometry alone is not enough. */
  wordClass: string;
  tagClass: string;
  proofClass: string;
};

/* The 360 frame, transcribed from node 1208:3049. */
const MOBILE: Artwork = {
  ring: RING,
  tags: TAGS,
  word: HERO_WORD,
  proofs: PROOFS,
  wordClass: "hero-word-bold",
  tagClass: "hero-tag-bold",
  proofClass: "m-title-m-semibold",
};

/* The 1152 frame, reconstructed from Figma's render of
   `header/ animation-web` — see scripts/hero_layout_web.py for which figures
   are measurement-backed and which are assumed. */
const WEB: Artwork = {
  ring: WEB_RING,
  tags: WEB_TAGS,
  word: WEB_HERO_WORD,
  proofs: WEB_PROOFS,
  wordClass: "hero-word-bold-web",
  tagClass: "hero-tag-bold-web",
  proofClass: "m-title-l-semibold",
};

/**
 * One frame's worth of artwork, absolutely positioned from a spec.
 *
 * Both breakpoints render this; only the numbers and the type classes change.
 * The animation does NOT: every @keyframes rule in hero-animation.css
 * animates opacity and *deltas* (translate, rotate, scale), never absolute
 * positions, so one set of keyframes drives both frames and the class hooks
 * (`hv-ring`, `hv-tag-N`, `hv-proof-N`) are shared.
 *
 * Hidden from assistive tech in full — AnimatedHeader states the proposition
 * once, in text, rather than having two copies of the artwork read out.
 */
function HeroArtwork({ spec }: { spec: Artwork }) {
  const { ring, tags, word, proofs } = spec;
  return (
    <div aria-hidden className="absolute inset-0">
      {/* Figma 1208:3053. One turn per loop. */}
      <svg
        className="hv-ring absolute"
        style={{ left: ring.left, top: ring.top }}
        width={ring.size}
        height={ring.size}
        viewBox={`0 0 ${ring.size} ${ring.size}`}
        fill="none"
      >
        <circle
          cx={ring.size / 2}
          cy={ring.size / 2}
          r={ring.outer.r}
          stroke="currentColor"
          strokeOpacity={ring.outer.opacity}
          strokeWidth={ring.outer.width}
        />
        <circle
          cx={ring.size / 2}
          cy={ring.size / 2}
          r={ring.inner.r}
          stroke="currentColor"
          strokeOpacity={ring.inner.opacity}
          strokeWidth={ring.inner.width}
        />
        <circle
          cx={ring.dot.cx}
          cy={ring.dot.cy}
          r={ring.dot.r}
          fill="currentColor"
          fillOpacity={ring.dot.opacity}
        />
      </svg>

      {proofs.map((proof) => (
        <p
          key={proof.id}
          className={`hv-proof-${proof.id} ${spec.proofClass} absolute text-center`}
          style={{ left: proof.left, top: proof.top, width: proof.width }}
        >
          {proof.text}
        </p>
      ))}

      {tags.map((tag) => (
        <p
          key={tag.id}
          className={`hv-tag-${tag.id} ${spec.tagClass} absolute flex items-center justify-center text-textcolor-grey-900-primary ${TAG_BACKGROUND[tag.token]}`}
          style={{
            left: tag.left,
            top: tag.top,
            width: tag.width,
            height: tag.height,
            rotate: `${TAG_ROTATION}deg`,
            borderRadius: 6,
            boxShadow: "var(--shadow-hero-tag)",
          }}
        >
          {tag.text}
        </p>
      ))}

      <p
        className={`${spec.wordClass} absolute text-center`}
        style={{
          left: word.left,
          top: word.top,
          width: word.width,
          textShadow: word.shadow,
        }}
      >
        {word.text}
      </p>
    </div>
  );
}

/**
 * The homepage's animated header.
 *
 * Figma draws it twice: node 1208:3049 "Header/ Animated" at 360x395, whose
 * top 28px is a device status bar and is omitted for the reason Header.tsx
 * gives, and `header/ animation-web` at 1152x380, which is a web frame and so
 * has no status bar to omit. Both keep their Figma geometry, which is why the
 * children are absolutely positioned from a spec file rather than laid out in
 * flow — the composition is artwork, not a document.
 *
 * At md the frame swaps wholesale rather than scaling: the ring grows 180 ->
 * 320 while the type steps only 44 -> 60 and 28 -> 35, so no single transform
 * takes one frame to the other.
 */
export function AnimatedHeader({
  location = "Bangalore",
  onSelectLocation,
}: AnimatedHeaderProps) {
  const locationContent = (
    <>
      <IconLocation06 className="size-4 shrink-0" />
      <span className="m-title-m-semibold">{location}</span>
    </>
  );

  return (
    <header
      className="relative h-(--hero-h) w-(--container-frame) overflow-clip text-base-white xl:h-(--hero-h-web) xl:w-full"
      style={
        {
          "--hero-h": `${FRAME_HEIGHT}px`,
          "--hero-h-web": `${WEB_FRAME_HEIGHT}px`,
          background: BACKGROUND,
        } as React.CSSProperties
      }
    >
      {/* --- decorative layer, back to front ------------------------------
          Two frames, one visible at a time. They are separate element trees
          rather than one tree re-measured at 1280 because the 360 frame is
          signed off: this way nothing it renders changes. */}
      <div className="xl:hidden">
        <HeroArtwork spec={MOBILE} />
      </div>
      <div className="hidden xl:block">
        <HeroArtwork spec={WEB} />
      </div>

      {/* Every phase spells one claim about the same noun, and only one is
          on screen at a time. Announcing the live one would mean timing the
          DOM to the animation; announcing all four at once would read as
          nonsense. So the visible artwork is hidden from assistive tech and
          the whole proposition is stated once, in order, here. One copy, not
          one per frame — the artwork is duplicated, the words are not. */}
      <h1 className="sr-only">
        {TAGS.map((tag) => tag.text.toLowerCase()).join(", ")} {HERO_WORD.text}
      </h1>
      <ul className="sr-only">
        {TAGS.map((tag, index) => (
          <li key={tag.id}>
            {tag.text.toLowerCase()} {HERO_WORD.text} — {PROOFS[index].text}
          </li>
        ))}
      </ul>

      {/* --- navigation, above the artwork -------------------------------- */}
      {/* White on the gradient, and without the wallet the white header
          carries — this is the nav as node 1208:3643 draws it, not a restyle
          of Header.tsx, which is left untouched for the other screens. The
          call icon was dropped with the 265 revision, so the row is a plain
          start-aligned flex rather than space-between.

          The web frame does not draw a nav at all; keeping this one was a
          decision, so it carries over unscaled — same 64px row, same 24px
          icons — rather than being invented at a larger size. */}
      <nav className="absolute inset-x-0 top-0 flex h-16 items-center px-xl py-md">
        <div className="flex items-center gap-md">
          <button
            type="button"
            aria-label="Go back"
            className="flex size-6 items-center justify-center"
          >
            <IconArrowLeft02 className="size-6" />
          </button>

          {onSelectLocation ? (
            <button
              type="button"
              onClick={onSelectLocation}
              aria-label={`Change city, currently ${location}`}
              className="flex items-center gap-xs"
            >
              {locationContent}
            </button>
          ) : (
            <p className="flex items-center gap-xs">{locationContent}</p>
          )}
        </div>

      </nav>
    </header>
  );
}
