import { randomInt } from "node:crypto";
import { UpstreamError } from "@/lib/http";
import { getPayableAmountForCity, isProductAvailableInCity } from "@/lib/data";
import { initiatePayment } from "@/lib/medibuddy";
import { createPaymentToken, safeReturnPath } from "@/lib/payment-token";
import { EMAIL_PATTERN, PHONE_PATTERN } from "@/lib/pricing";
import { devSessionFromForm, getSession } from "@/lib/session";

export const preferredRegion = "bom1";
export const dynamic = "force-dynamic";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

function clientOrderId() {
  let id = "";
  for (let i = 0; i < 10; i++) id += ALPHABET[randomInt(ALPHABET.length)];
  return id;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

/** JSON safe to inline in a <script>. */
function scriptJson(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

const PAGE_STYLE = `
  *{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
  font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#f5f7fa;color:#101828;padding:24px}
  .card{max-width:360px;width:100%;background:#fff;border-radius:12px;padding:24px;box-shadow:0 1px 3px rgba(16,24,40,.1);
  display:flex;flex-direction:column;gap:12px;text-align:center}
  h1{font-size:18px;margin:0}p{font-size:14px;line-height:1.5;margin:0;color:#475467}
  a{display:block;margin-top:8px;padding:10px 16px;border-radius:8px;background:#0066DC;color:#fff;text-decoration:none;font-weight:600;font-size:14px}`;

function htmlPage(title: string, body: string, status = 200) {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)}</title><style>${PAGE_STYLE}</style></head><body>${body}</body></html>`,
    {
      status,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "referrer-policy": "strict-origin-when-cross-origin",
        "x-content-type-options": "nosniff",
      },
    },
  );
}

function errorPage(message: string, backUrl: string, status: number) {
  return htmlPage(
    "Payment couldn't start",
    `<main class="card"><h1>Payment couldn&#39;t start</h1><p>${escapeHtml(message)}</p><a href="${escapeHtml(backUrl)}">Go back</a></main>`,
    status,
  );
}

function isSameOrigin(request: Request) {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite) return fetchSite === "same-origin";
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function field(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return errorPage("The request was incomplete. Please try again.", "/", 400);
  }

  const backUrl = safeReturnPath(field(form, "returnTo"));
  if (!isSameOrigin(request)) {
    return errorPage("This payment request didn't come from Healthverse.", backUrl, 403);
  }

  const productId = field(form, "productId");
  const cityId = field(form, "cityId");
  const contact = field(form, "contact");
  const email = field(form, "emailID");
  const beneficiaryId = field(form, "beneficiaryId");

  if (!productId || !cityId || !beneficiaryId) {
    return errorPage("Some details were missing. Please try again.", backUrl, 400);
  }
  if (!PHONE_PATTERN.test(contact)) {
    return errorPage("Enter a valid 10-digit mobile number.", backUrl, 400);
  }
  if (!EMAIL_PATTERN.test(email)) {
    return errorPage("Enter a valid e-mail address.", backUrl, 400);
  }

  const session = await getSession();
  const dev = devSessionFromForm(form);
  const authToken = session.authToken || dev.authToken;
  const pmEntityId = session.pmEntityId || dev.pmEntityId;
  if (!authToken) {
    return errorPage("Please log in before paying.", backUrl, 401);
  }

  try {
    const available = await isProductAvailableInCity(productId, cityId, pmEntityId);
    if (!available) {
      return errorPage("This program isn't available in your city.", backUrl, 400);
    }
    const payable = await getPayableAmountForCity(productId, cityId);
    if (!payable || payable <= 0) {
      return errorPage("This program can't be bought right now.", backUrl, 400);
    }

    const payment = await initiatePayment({
      amount: payable,
      clientOrderId: clientOrderId(),
      phoneNumber: contact,
      userEmail: email,
    });
    if (payment.amountPaise !== payable * 100) {
      return errorPage("The payment amount didn't match. Please try again.", backUrl, 502);
    }

    const token = createPaymentToken({
      orderId: payment.orderId,
      amount: payable * 100,
      backUrl,
      productId,
      cityId,
      mobile: contact,
      email,
      beneficiaryId,
    });

    const config = {
      key: payment.key,
      order_id: payment.orderId,
      amount: payment.amountPaise,
      currency: "INR",
      name: "MediBuddy",
      description: "Healthverse program",
      image: "https://www.medibuddy.in/assets/images/logo_medibuddy.png",
      prefill: { email, contact },
      notes: payment.notes,
      theme: { color: "#0066DC" },
    };

    return htmlPage(
      "Complete your payment",
      `<main class="card" id="status"><h1>Opening secure payment&hellip;</h1><p>Don&#39;t close this window.</p><a href="${escapeHtml(backUrl)}">Cancel</a></main>
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
<script>
(function(){
  var config = ${scriptJson(config)};
  var backUrl = ${scriptJson(backUrl)};
  var token = ${scriptJson(token)};
  function back(){ location.replace(backUrl); }
  if (typeof Razorpay !== "function") {
    document.getElementById("status").innerHTML = "<h1>Payment couldn&#39;t load</h1><p>Check your connection and try again.</p>";
    var a = document.createElement("a"); a.href = backUrl; a.textContent = "Go back";
    document.getElementById("status").appendChild(a);
    return;
  }
  config.handler = function(){ location.replace(backUrl + "#hv_payment=" + encodeURIComponent(token)); };
  config.modal = { ondismiss: back };
  new Razorpay(config).open();
})();
</script>`,
    );
  } catch (error) {
    if (error instanceof UpstreamError) {
      return errorPage(error.message, backUrl, error.status);
    }
    console.error("[healthverse] checkout failed:", error instanceof Error ? error.message : error);
    return errorPage("Something went wrong. Please try again.", backUrl, 500);
  }
}
