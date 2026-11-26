#!/usr/bin/env python3
"""
The animated header's motion spec, transcribed from Figma.

Source: Figma "Health Verse Revamp_Jan25", node 1208:3049 "Header/ Animated",
via the Figma MCP `get_motion_context` tool (recursive). The tool returns
motion.dev snippets; each track below is a verbatim transcription of one
`animate` / `transition` pair:

    PROP: (values, times, easings)

`times` are fractions of the 16s loop. `easings` has one entry per segment
(len(values) - 1), or is a single string applied to every segment.

Two Figma conventions matter downstream:

  * `x` / `y` are DELTAS from the node's canvas position, not absolute
    coordinates. Confirmed by proof 2, whose canvas y is 302 and whose
    plateau delta is -8, landing it on y=294 beside proofs 3 and 4.
  * `rotate` is ABSOLUTE degrees. Confirmed because each node's bounding box
    in `get_metadata` equals its unrotated size rotated by its plateau value.

`scaleX` and `scaleY` are equal on every object, so they collapse to a single
uniform `scale`. The tags animate `scaleY` only.
"""

LOOP_SECONDS = 16

# Figma emits these motion.dev keywords; the CSS keywords are the same curves.
EASE_KEYWORDS = {
    "linear": "linear",
    "easeIn": "ease-in",       # cubic-bezier(0.42, 0, 1, 1)
    "easeOut": "ease-out",     # cubic-bezier(0, 0, 0.58, 1)
    "easeInOut": "ease-in-out",  # cubic-bezier(0.42, 0, 0.58, 1)
}

BEZIER = {
    "linear": None,
    "easeIn": (0.42, 0.0, 1.0, 1.0),
    "easeOut": (0.0, 0.0, 0.58, 1.0),
    "easeInOut": (0.42, 0.0, 0.58, 1.0),
}

# nodeId -> (layer name, role, {property: (values, times, easings)})
TRACKS = {
    "1208:3053": ("Ring", "ring", {
        "rotate": ([0, 360], [0, 1], "linear"),
    }),

    # --- proofs -------------------------------------------------------------
    # Timings are Figma's own, unchanged by the reframe: each line fades in
    # just after its tag and holds for that quarter of the loop. Only the
    # canvas position moved (hero_layout.PROOF_SHIFT); the y values here are
    # deltas from it, so they needed no adjustment.
    "1208:3111": ("proof 1", "proof", {
        "opacity": ([0, 0, 1, 1, 0, 0], [0, 0.0125, 0.035, 0.2325, 0.245, 1],
                    ["linear", "linear", "linear", (0.5, 0, 0.5, 1), "linear"]),
        "y": ([8, 8, 0, 0, -8, -8], [0, 0.0125, 0.035, 0.2325, 0.245, 1],
              ["linear", "easeOut", "linear", "linear", "linear"]),
    }),
    "1208:3098": ("proof 2", "proof", {
        "opacity": ([0, 0, 1, 1, 0, 0], [0, 0.26, 0.2825, 0.4825, 0.495, 1], "linear"),
        "y": ([0, 0, -8, -8, -16, -16], [0, 0.26, 0.2825, 0.4825, 0.495, 1],
              ["linear", "easeOut", "linear", "easeIn", "linear"]),
    }),
    "1208:3085": ("proof 3", "proof", {
        "opacity": ([0, 0, 1, 1, 0, 0], [0, 0.51, 0.5325, 0.7325, 0.745, 1], "linear"),
        "y": ([8, 8, 0, 0, -8, -8], [0, 0.51, 0.5325, 0.7325, 0.745, 1],
              ["linear", "easeOut", "linear", "easeIn", "linear"]),
    }),
    "1208:3072": ("proof 4", "proof", {
        "opacity": ([0, 0, 1, 1, 0, 0], [0, 0.76, 0.7825, 0.9825, 0.995, 1], "linear"),
        "y": ([8, 8, 0, 0, -8, -8], [0, 0.76, 0.7825, 0.9825, 0.995, 1],
              ["linear", "easeOut", "linear", "easeIn", "linear"]),
    }),

    # --- tags ---------------------------------------------------------------
    "1208:3171": ("tag 1", "tag", {
        "opacity": ([0, 1, 1, 0, 0], [0, 0.0075, 0.2325, 0.2475, 1], "linear"),
        "scaleY": ([0, 0.96, 1.1, 1, 1, 0, 0],
                   [0, 0.0175, 0.0219, 0.035, 0.2325, 0.2475, 1],
                   [(0.5, 0, 0.5, 1), "easeOut", (0.5, 0, 0.5, 1), "linear", "easeIn", "linear"]),
    }),
    "1208:3156": ("tag 2", "tag", {
        "opacity": ([0, 0, 1, 1, 0, 0], [0, 0.2475, 0.255, 0.4913, 0.4975, 1], "linear"),
        "scaleY": ([0, 0, 1.1, 1, 1, 0, 0],
                   [0, 0.255, 0.2694, 0.2825, 0.4825, 0.4975, 1],
                   ["linear", "easeOut", "easeInOut", "linear", "easeIn", "linear"]),
    }),
    "1208:3140": ("tag 3", "tag", {
        "opacity": ([0, 0, 1, 1, 0, 0], [0, 0.4975, 0.505, 0.7413, 0.7475, 1],
                    ["linear", "linear", "linear", (0.5, 0, 0.5, 1), "linear"]),
        "scaleY": ([0, 0, 1.1, 1, 1, 0, 0],
                   [0, 0.4975, 0.5194, 0.5325, 0.7325, 0.7475, 1],
                   ["linear", "easeOut", "easeInOut", "linear", "easeIn", "linear"]),
    }),
    "1208:3125": ("tag 4", "tag", {
        "opacity": ([0, 0, 1, 1, 0, 0], [0, 0.7475, 0.755, 0.9913, 0.9975, 1], "linear"),
        "scaleY": ([0, 0, 1.1, 1, 1, 0, 0],
                   [0, 0.7475, 0.7694, 0.7825, 0.9825, 0.9975, 1],
                   ["linear", "easeOut", "easeInOut", "linear", "easeIn", "linear"]),
    }),

    # The sixteen object tracks were removed with the objects themselves
    # when the header shrank to 265. Their keyframes were the bulk of
    # hero-animation.css; what remains is the ring, four tags and four
    # proof lines. Figma's own motion data for the objects is recoverable
    # from get_motion_context on 1208:3049 if they ever return.
}


def validate():
    """Each track must have one time per value and one easing per segment."""
    problems = []
    for node, (name, _role, props) in TRACKS.items():
        for prop, (values, times, eases) in props.items():
            if len(values) != len(times):
                problems.append(
                    f"{name} {prop}: {len(values)} values vs {len(times)} times")
            if not isinstance(eases, str) and len(eases) != len(times) - 1:
                problems.append(
                    f"{name} {prop}: {len(eases)} easings, expected {len(times) - 1}")
            if times[0] != 0 or times[-1] != 1:
                problems.append(f"{name} {prop}: times must span 0..1, got "
                                f"{times[0]}..{times[-1]}")
            if list(times) != sorted(times):
                problems.append(f"{name} {prop}: times not ascending")
    return problems


if __name__ == "__main__":
    issues = validate()
    print(f"{len(TRACKS)} animated nodes, {LOOP_SECONDS}s loop")
    if issues:
        for line in issues:
            print("  FAIL", line)
        raise SystemExit(1)
    print("  all tracks well-formed")
