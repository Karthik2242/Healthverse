import { readJson } from "@/lib/api";
import { getProductOrderDetails, isProductAvailableInCity } from "@/lib/data";
import {
  IST_OFFSET_MS,
  capturePayment,
  confirmLead,
  createLead,
  fetchBeneficiaries,
  getLatestLeadId,
  getUserProfile,
  punchOrder,
  sendWhatsAppConfirmation,
} from "@/lib/medibuddy";
import { verifyPaymentToken } from "@/lib/payment-token";
import { getSession } from "@/lib/session";

export const preferredRegion = "bom1";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const ENTITY_ID = 11172035;

type Step = "verify" | "capture" | "lead" | "order" | "confirm";

class StepError extends Error {}

function logFailure(step: string, error: unknown) {
  console.error(`[healthverse] ${step} failed:`, error instanceof Error ? error.message : error);
}

export async function POST(request: Request) {
  const body = await readJson(request);
  const token = typeof body.token === "string" ? body.token : "";
  const session = await getSession(request);

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: Record<string, unknown>) =>
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      const step = (name: Step, status: "active" | "done" | "skipped") =>
        send({ type: "step", step: name, status });

      let paymentId: string | null = null;

      try {
        /* verify */
        step("verify", "active");
        const payload = verifyPaymentToken(token);
        if (!payload) throw new StepError("This payment link has expired or is invalid.");
        if (!session.authToken) throw new StepError("Please log in again to finish your order.");
        if (!session.serverToken) throw new StepError("Your session is missing details. Please log in again.");

        const [order, profileResult, beneficiariesResult] = await Promise.all([
          getProductOrderDetails(payload.productId, payload.cityId),
          getUserProfile(session.authToken),
          fetchBeneficiaries(session.authToken),
        ]);
        if (profileResult.status !== "ok") throw new StepError("We couldn't load your profile. Please log in again.");
        const profile = profileResult.profile;
        const pmEntityId = session.pmEntityId || profile.pmEntityId;

        if (!order) throw new StepError("This program is no longer available.");
        if (!(await isProductAvailableInCity(payload.productId, payload.cityId, pmEntityId))) {
          throw new StepError("This program isn't available in your city.");
        }
        if (payload.amount !== order.payable * 100) throw new StepError("The payment amount didn't match.");
        if (beneficiariesResult.status !== "ok") throw new StepError("Please log in again to finish your order.");
        const beneficiary = beneficiariesResult.beneficiaries.find((b) => b.maid === payload.beneficiaryId);
        if (!beneficiary) throw new StepError("We couldn't find the selected person.");
        step("verify", "done");

        /* capture */
        step("capture", "active");
        paymentId = await capturePayment(order.payable, payload.orderId);
        if (!paymentId) throw new StepError("We couldn't confirm your payment. If you were charged, it will be refunded.");
        step("capture", "done");

        const cityName = order.cityName || profile.address.city;
        const dobDate =
          beneficiary.dobMs !== null
            ? new Date(beneficiary.dobMs + IST_OFFSET_MS).toISOString().slice(0, 10)
            : "";

        /* lead — never blocks the order */
        step("lead", "active");
        let leadId: number | null = null;
        try {
          const latest = await getLatestLeadId();
          if (latest !== null) {
            const id = latest + 1;
            const created = await createLead({
              id,
              Name: beneficiary.name,
              Phone: Number(payload.mobile),
              Email: payload.email,
              createdon: new Date().toISOString(),
              createdby: beneficiary.name,
              gender: beneficiary.gender,
              dob: dobDate,
              City: cityName,
              productid: order.productId,
              productName: order.title,
            });
            if (created) leadId = id;
          }
        } catch (error) {
          logFailure("lead", error);
        }
        step("lead", leadId === null ? "skipped" : "done");

        /* order */
        step("order", "active");
        const now = new Date().toISOString();
        const orderId = await punchOrder({
          createdByApp: "0",
          discountCode: "0",
          providerName: order.partnerName,
          amountAfterDiscount: order.payable,
          actualAmount: order.payable,
          transactionId: paymentId,
          paymentMode: "RAZORPAYPOPUP",
          paymentState: "Paid",
          employeeId: profile.employeeId,
          entityId: ENTITY_ID,
          entityName: "0",
          employeeName: profile.employeeName,
          employeeEmail: profile.employeeEmail,
          employeeContactNo: profile.employeeContactNo,
          paymentSuccessUrl:
            "https://www.medibuddy.in/wapi/validatepayment/[REQ_NO]/[UDF1]/[CHECKSUM]/[PGTXN_ID]",
          paymentFailureUrl: "https://www.medibuddy.in/wapi/validatepayment/[REQ_NO]/[UDF1]",
          source: 0,
          orderItems: [
            {
              productId: Number(order.productId),
              productName: order.title,
              productType: "27368",
              preferredDC: [
                { id: 0, name: order.partnerName, firstPrefTime: now, secPrefTime: now },
              ],
              entityId: ENTITY_ID,
              firstName: beneficiary.name,
              employeeId: profile.employeeId,
              gender: beneficiary.gender,
              dob: beneficiary.dobMs !== null ? `/Date(${beneficiary.dobMs}+0530)/` : "",
              addressLine1: profile.address.addressLine1,
              addressLine2: profile.address.addressLine2,
              city: cityName,
              pincode: profile.address.pincode,
              emailId: payload.email,
              contactNum: payload.mobile,
              discountCode: "0",
              isSponsored: false,
              isPaid: true,
              amount: order.payable,
              maid: String(beneficiary.maid),
              quantity: 1,
              appointmentDate: now,
              relation: beneficiary.relation,
              visitType: "Appointment",
              source: 0,
              invoiceTo: 0,
              clientLocation: cityName,
              doctorId: 0,
              doctorName: "0",
              alternateEmail: "0",
              additionalProperties: { PMEntityId: pmEntityId },
              walletDeductionInfo: [
                {
                  walletName: "0",
                  payableAmount: 0,
                  nonPayableAmount: 0,
                  reason: "",
                  trackingNumber: "0",
                  accountCode: "0",
                },
              ],
              isCashless: false,
              attachFiles: {},
              discountedAmount: 0,
            },
          ],
          customerMediAssistId: 0,
          discountedAmount: 0,
          additionals: {
            IsCore: "True",
            ProgramDuration: order.duration,
            GMV: String(order.mrpPrice),
            ProviderCost: "0",
            paymentType: "0",
            topic: order.title,
            comments: "android",
            test: "test",
            flowType: "PGflow",
            visitType: "Appointment",
          },
          forUserId: 0,
          paymentGatewayOptions: "RAZORPAYPOPUP",
          requestAccessToken: session.serverToken,
          appId: 9194,
          uuid: 0,
          punchOrderType: "preOrder",
        });
        if (!orderId) {
          throw new StepError("Your payment went through but we couldn't place the order. Our team will reach out.");
        }
        step("order", "done");

        /* confirm — logged only */
        step("confirm", "active");
        const confirmations = await Promise.allSettled([
          leadId !== null
            ? confirmLead({ id: leadId, orderid: orderId, AmtPaid: order.payable, Paymentid: paymentId })
            : Promise.resolve(true),
          sendWhatsAppConfirmation({
            customerName: beneficiary.name,
            phoneNumber: payload.mobile,
            packageName: order.title,
            orderId,
          }),
        ]);
        confirmations.forEach((result, i) => {
          if (result.status === "rejected" || result.value === false) {
            logFailure(i === 0 ? "lead confirmation" : "WhatsApp confirmation", result.status === "rejected" ? result.reason : "not ok");
          }
        });
        step("confirm", "done");

        send({
          type: "done",
          paymentId,
          orderId,
          amountPaid: order.payable,
          gmv: order.mrpPrice,
          packageName: order.title,
          patientName: beneficiary.name,
          successMsg: order.successMsg,
        });
      } catch (error) {
        if (!(error instanceof StepError)) logFailure("payment completion", error);
        send({
          type: "error",
          ...(paymentId ? { paymentId } : {}),
          message:
            error instanceof StepError
              ? error.message
              : "Something went wrong while finishing your order.",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
