"use client";

import { useId, useState } from "react";
import { IconChevronDown } from "@/components/icons/faq";

type FaqEntry = {
  question: string;
  answer: string;
};

/**
 * PLACEHOLDER — replace before launch.
 *
 * Only the first answer exists in the design. The other four are awaiting
 * copy and are marked below rather than invented: they are statements of
 * MediBuddy policy (refunds, cancellation, corporate wallet, checkup
 * preparation) that have to come from the business, not from a guess.
 */
const ANSWER_PENDING = "[Answer copy pending]";

const FAQS: FaqEntry[] = [
  {
    question:
      "How long does it take to activate the subscription after payment?",
    answer:
      "Yes, you can try us for free for 30 days. If you want, we'll provide you with a free, personalized 30-minute onboarding call to get you up and running as soon as possible.",
  },
  { question: "What is the refund policy?", answer: ANSWER_PENDING },
  {
    question: "Can I use my corporate wallet as a mode of payment?",
    answer: ANSWER_PENDING,
  },
  {
    question: "What if I want to cancel my subscription?",
    answer: ANSWER_PENDING,
  },
  {
    question: "What should I do before a Health Checkup?",
    answer: ANSWER_PENDING,
  },
];

/**
 * FAQ — Figma node 1050:6950; desktop measured at 1280.
 *
 * The desktop list is 1120 wide inside the 1152 content box and its rows run
 * question (1072, fill) + 24 gap + 24 chevron. Row rhythm is unchanged from
 * mobile: the list gaps 12 and every row but the first carries 24px of top
 * padding with the divider drawn at its edge.
 *
 * That 1120 is a WIDTH, not an inset: the list starts flush with the section
 * heading, as Figma draws it and as every other section on the page does, and
 * simply stops 32px short of the content box's right edge — the same way the
 * brand tiles end at 1000.7 and the step tiles at 828. Expressing it as 16px
 * of padding instead indented the rows past the heading.
 *
 * That reproduces Figma's 274 hug exactly. The pitch is 62, not the 60 the
 * question's own 24px line box would suggest, because the chevron carries 2px
 * of top padding to sit on the text's cap line — so a row is 26 and the list
 * is 26 + 4 x 62 = 274, against a measured 62.5 pitch in the render.
 *
 * The answer's desktop fill is not visible in any of the supplied panels, so
 * it stays Grey 700 as on mobile.
 */
export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const panelPrefix = useId();

  return (
    <section
      aria-labelledby="faq"
      className="flex flex-col gap-xl pt-4xl"
    >
      <h2
        id="faq"
        className="m-title-l-semibold text-textcolor-grey-900-primary"
      >
        Frequently Asked Questions
      </h2>

      <ul className="flex flex-col gap-lg xl:max-w-[1120px]">
        {FAQS.map(({ question, answer }, index) => {
          const isOpen = openIndex === index;
          const panelId = `${panelPrefix}-panel-${index}`;

          return (
            <li
              key={question}
              /* Every row but the first carries a divider above it, with the
                 24px of breathing room inside the row. The rule is drawn as
                 an inset shadow rather than a border: Figma keeps the stroke
                 inside the frame, so a border would add 1px to each row's
                 auto height. */
              className={
                index === 0
                  ? ""
                  : "pt-3xl shadow-[inset_0_1px_0_0_var(--color-border-secondary)]"
              }
            >
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : index)}
                aria-expanded={isOpen}
                aria-controls={panelId}
                className="flex w-full items-start gap-md text-left xl:gap-3xl"
              >
                <span className="m-title-s-semibold flex-1 text-textcolor-grey-700-secondary xl:d-title-s-medium">
                  {question}
                </span>
                <span className="shrink-0 pt-xxs">
                  <IconChevronDown
                    className={`size-6 text-brand-blue-600 transition-transform duration-200 ease-out ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </span>
              </button>

              {isOpen && (
                /* 32px right inset keeps the answer in the same column as the
                   question: 8px gap plus the 24px chevron. */
                <div id={panelId} className="mt-md pr-4xl xl:pr-6xl">
                  <p className="m-body-s-regular text-textcolor-grey-700-secondary xl:d-caption-s-regular">
                    {answer}
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
