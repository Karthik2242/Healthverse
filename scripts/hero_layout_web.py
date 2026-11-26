#!/usr/bin/env python3
"""
The animated header's DESKTOP layout — Figma frame `header/ animation-web`,
1152x380, clip content on.

PROVENANCE IS DIFFERENT HERE, AND THAT IS WHY THIS IS A SEPARATE FILE.

hero_layout.py is a transcription: every number came out of
`get_design_context` for node 1208:3049. This file is a RECONSTRUCTION. No
node id or file key for the web frame was available, so the geometry was
measured off Figma's own render of it (the frame's selection screenshot) with
the pixel technique used for the 265 reframe. Keeping the two apart means a
reader never has to wonder which kind of number they are looking at.

Scale recovery: the frame occupies x 33..1609, y 78..599 of the render, so
1576 render px for 1152 design px -> 1.3681. The height then reads 380.1
against the panel's 380, and the ring (below) comes out at 319.95 against a
round 320, so the scale is good to about 0.02%.

CONFIDENCE, HIGHEST FIRST

  * Frame 1152x380, clip content, linear gradient fill. Read off the Figma
    properties panel, not measured. Certain.

  * The ring. Two independent scans — one down the vertical centre line, one
    across the horizontal — agree on the outer diameter (309.9 / 309.6), the
    inner diameter (252.2 / 251.8) and the centre (575.43, 190.45). That
    centre is the frame's own centre to within half a pixel, and the whole
    ring is the mobile ring scaled by exactly 320/180, which reproduces both
    circles to within 0.25%. As certain as a measurement gets.

  * The tag. Scales uniformly by 1.25 from mobile, confirmed twice: the
    GENUINE letter ink ratio is 1.25 on both axes, and rebuilding the box
    from scaled padding plus scaled text gives 171.3 against 171.7 measured.
    Tag 1's box centre lands on x 576.0, the frame centre, as it does on
    mobile.

  * The word. Ink measures 274.8 x 45.3; its width and height ratios against
    mobile agree to 0.005 (1.347 / 1.352), so this is a uniform type scale
    rather than a different face. That implies 59.3px, and 60 is the only
    sensible token in range — see WORD_SCALE for the 1.2% that is unresolved.

  * The proof lines and the nav are NOT IN THIS FRAME AT ALL. Both are
    assumptions, flagged at their definitions. The nav is there because the
    design decision was to keep it; the proof lines because they were kept in
    the animation on mobile.
"""

import math

import hero_layout as M  # the 360 transcription, for the scale relationships

FRAME_WIDTH = 1152
FRAME_HEIGHT = 380

# No TOP_INSET. The mobile frame's top 28px is a device status bar; this is a
# web frame and has none, so design y and rendered y are the same number.
TOP_INSET = 0

CENTRE_X = FRAME_WIDTH / 2          # 576 — every element is centred on it
CENTRE_Y = FRAME_HEIGHT / 2         # 190 — and the ring on this

# Same gradient as mobile; the render shows no change and the fill is one
# "Linear" entry at 100%.
BACKGROUND = M.BACKGROUND

# --- ring -------------------------------------------------------------------
# 320 across, centred in the frame. Measured outer stroke-to-stroke:
#   vertical   scan: top 35.5, bottom 345.4  -> d 309.9, centre y 190.45
#   horizontal scan: left 420.7, right 730.2 -> d 309.6, centre x 575.43
# plus a 10.2 stroke = 320.1 overall. The mobile ring is 180 overall, so:
RING_SCALE = 320 / 180              # 1.77778

RING = {
    "box": (CENTRE_X - 160, CENTRE_Y - 160, 320, 320),
    "outer": {
        "r": M.RING["outer"]["r"] * RING_SCALE,              # 155.15
        "stroke_width": M.RING["outer"]["stroke_width"] * RING_SCALE,   # 9.70
        "opacity": M.RING["outer"]["opacity"],
    },
    "inner": {
        "r": M.RING["inner"]["r"] * RING_SCALE,              # 126.30
        "stroke_width": M.RING["inner"]["stroke_width"] * RING_SCALE,   # 1.45
        "opacity": M.RING["inner"]["opacity"],
    },
    "dot": {
        "cx": M.RING["dot"]["cx"] * RING_SCALE,              # 160
        "cy": M.RING["dot"]["cy"] * RING_SCALE,              # 4.85
        "r": M.RING["dot"]["r"] * RING_SCALE,                # 4.85
        "opacity": M.RING["dot"]["opacity"],
    },
}

# Stroke opacities are NOT measured — they are mobile's, carried over. At 7%
# and 14% white they cannot be read off a render; what the scans recovered was
# each stroke's position and thickness, which is why the thicknesses above are
# scaled and the opacities are copied.

# --- tag --------------------------------------------------------------------
# 28/36 -> 35/45. Measured on tag 1 only (it is the one the render shows);
# the other three take the same 1.25 and the same vertical centre, exactly as
# the four mobile tags share a centre at y 126.
TAG_SCALE = 1.25
TAG_ROTATION = M.TAG_ROTATION       # -2 degrees, unchanged
TAG_CENTRE_Y = 143.25               # measured: tag 1 box 111.1 + 64.3/2

TAGS = [
    {
        **tag,
        # Centred on the frame and on the shared centre line, with the
        # bounding box scaled 1.25. Tag 1 checks out against the render:
        # 224.4 x 65.2 derived vs 223.7 x 64.3 measured.
        "box": (
            CENTRE_X - tag["box"][2] * TAG_SCALE / 2,
            TAG_CENTRE_Y - tag["box"][3] * TAG_SCALE / 2,
            tag["box"][2] * TAG_SCALE,
            tag["box"][3] * TAG_SCALE,
        ),
    }
    for tag in M.TAGS
]

# --- word -------------------------------------------------------------------
# 44/48 -> 60/65.45. The measured ink implies 59.3px, not 60. The 1.2% gap is
# left unresolved on purpose: it is the size of the difference between Figma's
# text rasteriser and Chrome's, 60 is the only plausible design value in that
# range, and nudging the figure to 59 to close a gap that the renderer itself
# may have opened would be false precision. If the node ever becomes readable,
# this is the first number to check.
WORD_SCALE = 60 / 44                # 1.363636

HERO_WORD = {
    # Centred, with the box scaled from mobile's 209x48. Measured ink top was
    # 199.5; mobile's ink sits 17px below its box top, which scales to 23.2,
    # putting the box at 176.3 -> 176.
    "box": (
        CENTRE_X - M.HERO_WORD["box"][2] * WORD_SCALE / 2,
        176.0,
        M.HERO_WORD["box"][2] * WORD_SCALE,
        M.HERO_WORD["box"][3] * WORD_SCALE,
    ),
    "text": M.HERO_WORD["text"],
    "shadow": M.HERO_WORD["shadow"],
}

# --- proof lines ------------------------------------------------------------
# ASSUMPTION. The web frame does not draw these. They are here because the
# decision on mobile was to keep the proof lines in the animation, so dropping
# them at md would have the header say less on the larger screen.
#
# Two things are assumed and neither is measurable:
#   * the type. 16/24 — Mozaic's Mobile/M-Title/L-semibold, already adopted
#     for this page's headings — rather than 14 x some scale, which lands on
#     17.5 and matches no token.
#   * the top. The word's box bottom is 241.45; mobile leaves 18px between
#     that edge and the proof plateau, which scales by WORD_SCALE to 24.5.
#
# Full-frame width and centred text, so no per-line widths are invented: on
# mobile each line carries a Figma box, here there is nothing to carry.
PROOF_PLATEAU_Y = 266.0

PROOFS = [
    {
        "id": proof["id"],
        "node": proof["node"],
        "text": proof["text"],
        # Each line's canvas y is the plateau minus the y its own track holds
        # it at mid-phase, so all four settle on the same line. Proof 2 rides
        # -8 at plateau, exactly as it does on mobile.
        "box": (0.0, PROOF_PLATEAU_Y + (8.0 if proof["id"] == "2" else 0.0),
                float(FRAME_WIDTH), 24.0),
    }
    for proof in M.PROOFS
]

# No objects, and none coming back: they were dropped at 265 for want of room
# and the web frame does not show them either.
OBJECTS: list[dict] = []
OBJECT_GROUPS: dict[str, tuple] = {}


def unrotate(box, degrees):
    """Recover a node's true size from its axis-aligned bounding box."""
    return M.unrotate(box, degrees)


def place(box, degrees=0.0):
    """Return (left, top, width, height) in rendered coordinates.

    Same contract as hero_layout.place, minus the status-bar shift: this
    frame has no status bar, so TOP_INSET is 0 and design y is rendered y.
    """
    x, y, bw, bh = box
    w, h = unrotate(box, degrees) if degrees else (bw, bh)
    cx, cy = x + bw / 2, y + bh / 2 - TOP_INSET
    return cx - w / 2, cy - h / 2, w, h


def check():
    """Re-derive the measured figures and complain if the maths drifted."""
    problems = []

    # The ring must come back out at the numbers the two scans found.
    outer_d = 2 * RING["outer"]["r"]
    inner_d = 2 * RING["inner"]["r"]
    overall = outer_d + RING["outer"]["stroke_width"]
    for label, got, want, tol in (
        ("ring outer diameter", outer_d, 309.75, 1.0),
        ("ring inner diameter", inner_d, 252.00, 1.0),
        ("ring overall", overall, 320.0, 0.5),
        ("ring centre x", RING["box"][0] + RING["box"][2] / 2, 575.43, 1.0),
        ("ring centre y", RING["box"][1] + RING["box"][3] / 2, 190.45, 1.0),
    ):
        if abs(got - want) > tol:
            problems.append(f"{label}: {got:.2f}, measured {want:.2f}")

    # Tag 1 is the only tag the render shows; it must match.
    t1 = TAGS[0]["box"]
    for label, got, want, tol in (
        ("tag 1 left", t1[0], 464.1, 1.5),
        ("tag 1 top", t1[1], 111.1, 1.5),
        ("tag 1 width", t1[2], 223.7, 1.5),
        ("tag 1 height", t1[3], 64.3, 1.5),
    ):
        if abs(got - want) > tol:
            problems.append(f"{label}: {got:.2f}, measured {want:.2f}")

    # Everything is centred on the frame.
    for label, box in (
        [("word", HERO_WORD["box"]), ("ring", RING["box"])]
        + [(f"tag {t['id']}", t["box"]) for t in TAGS]
    ):
        centre = box[0] + box[2] / 2
        if abs(centre - CENTRE_X) > 0.5:
            problems.append(f"{label} centre x is {centre:.2f}, want {CENTRE_X}")

    # Nothing may fall outside a clipped frame.
    for label, box, rot in (
        [("word", HERO_WORD["box"], 0.0)]
        + [(f"tag {t['id']}", t["box"], TAG_ROTATION) for t in TAGS]
        + [(f"proof {p['id']}", p["box"], 0.0) for p in PROOFS]
    ):
        _l, t, _w, h = place(box, rot)
        if t < 0 or t + h > FRAME_HEIGHT:
            problems.append(f"{label} spans y {t:.1f}..{t + h:.1f}, frame is 0..{FRAME_HEIGHT}")

    return problems


if __name__ == "__main__":
    print(f"frame {FRAME_WIDTH}x{FRAME_HEIGHT} (no status bar on web)\n")
    issues = check()
    print("derivation check:", "ok" if not issues else "FAILED")
    for line in issues:
        print("  ", line)
    print()
    l, t, w, h = place(RING["box"])
    print(f"ring   {w:7.2f}x{h:<7.2f} at ({l:7.2f}, {t:7.2f})  "
          f"outer r {RING['outer']['r']:.2f} stroke {RING['outer']['stroke_width']:.2f}")
    print("\ntags   (scale %.2f, centre y %.2f)" % (TAG_SCALE, TAG_CENTRE_Y))
    for tag in TAGS:
        l, t, w, h = place(tag["box"], TAG_ROTATION)
        print(f"  {tag['text']:<11} {w:7.2f}x{h:<6.2f} at ({l:7.2f}, {t:6.2f})")
    l, t, w, h = place(HERO_WORD["box"])
    print(f"\nword   {w:7.2f}x{h:<7.2f} at ({l:7.2f}, {t:7.2f})")
    print("\nproofs (assumed — not in the web frame)")
    for proof in PROOFS:
        l, t, w, h = place(proof["box"])
        print(f"  {proof['id']}  {w:7.2f}x{h:<6.2f} at ({l:7.2f}, {t:6.2f})  {proof['text'][:34]}")
