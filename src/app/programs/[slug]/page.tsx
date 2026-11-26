import { notFound } from "next/navigation";
import { BillSummary } from "@/components/site/details/BillSummary";
import { BuyBar } from "@/components/site/details/BuyBar";
import { Collapsible } from "@/components/site/details/Collapsible";
import { DetailsBanner } from "@/components/site/details/DetailsBanner";
import { DetailsHeader } from "@/components/site/details/DetailsHeader";
import { DetailsReviews } from "@/components/site/details/DetailsReviews";
import { PlanDetails } from "@/components/site/details/PlanDetails";
import { PROGRAMS, findProgram } from "@/components/site/programs/catalog";
import { CityPicker } from "@/components/city/CityPicker";

export function generateStaticParams() {
  return PROGRAMS.map(({ slug }) => ({ slug }));
}

export default async function ProgramPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const program = findProgram(slug);
  if (!program) notFound();

  const { details } = program;

  return (
    <>
      <DetailsHeader title={details.headerTitle} />

      {/* Reserves the sticky bar's height so the last element can scroll
          clear of it. The bar measures 168 since the "Please note" strip went
          to 12px and wrapped to a third line; 176 leaves a little slack. */}
      <main className="flex flex-col gap-3xl px-xl pt-3xl pb-44 xl:px-none">
        <div className="flex flex-col gap-xl">
          <DetailsBanner details={details} />
          {/* The duration used to be folded into the heading ("Cultfit Pass
              Pro- 12 Months"); it now sits on its own line beneath it, 14px
              regular against the heading's 16px semibold. The city stays on
              the heading's line, so the row aligns to the top rather than
              the centre. */}
          <div className="flex w-full items-start gap-xl">
            <div className="flex flex-1 flex-col">
              <h1 className="m-title-l-semibold text-textcolor-grey-900-primary xl:d-title-m-semibold">
                {details.title}
              </h1>
              <p className="m-body-m-regular text-textcolor-grey-700-secondary xl:d-title-s-medium">
                {details.duration}
              </p>
            </div>
            <CityPicker />
          </div>
        </div>

        {details.features.length > 0 && (
          <PlanDetails features={details.features} />
        )}

        {details.terms.length > 0 && (
          <Collapsible title="Terms and Conditions">
            <ol className="m-body-s-regular flex list-decimal flex-col gap-md ps-[18px] text-textcolor-grey-700-secondary">
              {details.terms.map((term) => (
                <li key={term}>{term}</li>
              ))}
            </ol>
          </Collapsible>
        )}

        {details.bill && <BillSummary bill={details.bill} />}

        {details.reviews.length > 0 && (
          <DetailsReviews reviews={details.reviews} />
        )}

        <a
          href="tel:"
          className="flex w-full items-center justify-center gap-sm rounded-md bg-base-white px-xl py-md text-brand-blue-600 shadow-xs inset-ring-1 inset-ring-brand-blue-300 xl:mx-auto xl:w-auto"
        >
          {/* Figma's button nests a 2px vertical "Text padding" frame inside
              the 8px one, which is what makes the control 40px rather than 36. */}
          <span className="m-title-m-semibold py-xxs">
            Still Have Questions? Call Us
          </span>
        </a>
      </main>

      {details.buy && <BuyBar buy={details.buy} slug={slug} />}
    </>
  );
}
