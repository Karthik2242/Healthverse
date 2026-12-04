import "server-only";
import { randomUUID } from "node:crypto";
import { asRecord, deepFind, firstString, upstream, upstreamMessage, UpstreamError } from "./http";
import { requireApiKey } from "./payment-token";

const REGISTER_ADVERTISER_ID = "934b994f-fd42-444d-9fda-88d54fe8e2c3";
const VERIFY_ADVERTISER_ID = "98b2536d-6da5-Lb50-9fbb-4e6ce0d7d231";
const APP_VERSION = "3.1.62";
const USER_TIMEOUT = 10_000;
const N8N_TIMEOUT = 20_000;
const N8N = "https://n8n-public.medibuddy.in/webhook";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/* ----------------------------------------------------------------- login */

export type OtpResult = { ok: true; otpDataId: string | number } | { ok: false; message: string };

function sessionId() {
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${Date.now()}__WEB__${suffix}`;
}

export async function sendOtp(phone: string, randomToken: string | null): Promise<OtpResult> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "mb-source": "medibuddy",
    "mb-platform": "healthverse-Bubble",
    "mb-s-sessionid": sessionId(),
    "mb-advertiser-id": REGISTER_ADVERTISER_ID,
    "mb-version-code": "1.0",
  };
  const token = randomToken || process.env.MB_RANDOM_TOKEN;
  if (token) headers["mb-random-token"] = token;

  const res = await upstream("https://www.medibuddy.in/unified-login/user/v2/register", {
    method: "POST",
    headers,
    timeoutMs: USER_TIMEOUT,
    body: {
      source: "medibuddy",
      platform: "medibuddyInWeb",
      phonenumber: phone,
      screen: "login-page",
      advertiserId: REGISTER_ADVERTISER_ID,
      mbUserId: null,
    },
  });

  const otpDataId = deepFind(res.json, "otpDataId");
  const failed = asRecord(res.json).success === 0;
  if (!res.ok || failed || (typeof otpDataId !== "string" && typeof otpDataId !== "number")) {
    return { ok: false, message: upstreamMessage(res.json, "We couldn't send the OTP. Please try again.") };
  }
  return { ok: true, otpDataId };
}

export type VerifyResult =
  | { ok: true; authToken: string; serverToken: string | null; pmEntityId: string | null }
  | { ok: false; message: string };

export async function verifyOtp(phone: string, otp: string, otpDataId: string | number): Promise<VerifyResult> {
  const res = await upstream("https://loginprod.medibuddy.in/unified-login/user/verifyotpV3", {
    method: "POST",
    timeoutMs: USER_TIMEOUT,
    headers: {
      accept: "application/json, text/plain, */*",
      "content-type": "application/json",
      origin: "https://www.medibuddy.in",
      referer: "https://www.medibuddy.in/",
    },
    body: {
      source: "medibuddyInWeb",
      platform: "medibuddy",
      otp,
      otpDataId,
      phonenumber: phone,
      advertiserId: VERIFY_ADVERTISER_ID,
      imei: `MediBuddy_${randomUUID()}`,
      version: APP_VERSION,
      name: "",
      email: "",
      mbUserId: null,
    },
  });

  const json = asRecord(res.json);
  const user = asRecord(json.user);
  const authToken = firstString(user.token);
  if (!res.ok || json.isSuccess === false || json.success === 0 || !authToken) {
    return { ok: false, message: upstreamMessage(res.json, "That OTP didn't work. Please check it and try again.") };
  }
  return {
    ok: true,
    authToken,
    serverToken: firstString(json.longtoken) || null,
    pmEntityId: firstString(asRecord(user.userDetails).pmEntityID) || null,
  };
}

/* --------------------------------------------------------------- profile */

export type Profile = {
  userId: string;
  uuid: string;
  pmEntityId: string;
  employeeId: string;
  employeeName: string;
  employeeEmail: string;
  employeeContactNo: string;
  address: { addressLine1: string; addressLine2: string; city: string; pincode: string };
};

export type ProfileResult =
  | { status: "ok"; profile: Profile }
  | { status: "unauthorized" }
  | { status: "unavailable" };

export async function getUserProfile(authToken: string): Promise<ProfileResult> {
  let res;
  try {
    res = await upstream("https://www.medibuddy.in/WAPI/UserProfile.json", {
      timeoutMs: USER_TIMEOUT,
      headers: {
        accesstoken: authToken,
        accept: "application/json",
        platform: "web",
        booking_platform: "DESKTOP_WEB",
      },
    });
  } catch {
    return { status: "unavailable" };
  }
  if (res.status === 401 || res.status === 403) return { status: "unauthorized" };
  if (!res.ok) return { status: "unavailable" };

  const json = asRecord(res.json);
  const profile = asRecord(json.profile);
  if (!profile.userId && !profile.uuid) return { status: "unavailable" };

  const employee = asRecord(profile.employeeDetail);
  const addresses = Array.isArray(profile.userAddresses)
    ? (profile.userAddresses as unknown[]).map(asRecord)
    : [];
  const active = addresses.filter((a) => a.isActive !== false && a.active !== false);
  const address = active.find((a) => a.isPrimary === true || a.primary === true) ?? active[0] ?? {};

  return {
    status: "ok",
    profile: {
      userId: firstString(profile.userId),
      uuid: firstString(profile.uuid),
      pmEntityId: firstString(json.pmEntityId, asRecord(profile.entityPolicyDetails).entityId),
      employeeId: firstString(employee.id),
      employeeName: firstString(employee.name, profile.firstName),
      employeeEmail: firstString(employee.email, profile.primaryEmailId),
      employeeContactNo: firstString(employee.mobileNumber, profile.primaryPhoneNumber),
      address: {
        addressLine1: firstString(address.addressLine1),
        addressLine2: firstString(address.addressLine2),
        city: firstString(address.city),
        pincode: firstString(address.pincode),
      },
    },
  };
}

/* --------------------------------------------------------- beneficiaries */

export type Beneficiary = {
  maid: string;
  name: string;
  relation: string;
  relationId: number | null;
  isSelf: boolean;
  gender: "M" | "F" | "";
  /** Epoch ms, from .NET /Date(ms+0530)/. */
  dobMs: number | null;
  age: number | null;
  email: string;
  mobile: string;
};

export type Relation = { id: number; name: string };

const DEFAULT_RELATIONS: Relation[] = [
  { id: 5, name: "Father" },
  { id: 4, name: "Daughter" },
  { id: 8, name: "Son" },
  { id: 7, name: "Sister" },
  { id: 3, name: "Brother" },
  { id: 1001, name: "Friend" },
  { id: 23, name: "Others" },
];

function parseDotNetDate(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const match = /\/Date\((-?\d+)/.exec(value);
  if (match) return Number(match[1]);
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function ageFrom(dobMs: number | null) {
  if (dobMs === null) return null;
  const dob = new Date(dobMs + IST_OFFSET_MS);
  const now = new Date(Date.now() + IST_OFFSET_MS);
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const m = now.getUTCMonth() - dob.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < dob.getUTCDate())) age--;
  return age >= 0 ? age : null;
}

function gender(value: unknown): "M" | "F" | "" {
  const g = firstString(value).toLowerCase();
  if (g === "male" || g === "m") return "M";
  if (g === "female" || g === "f") return "F";
  return "";
}

function lastTen(value: unknown) {
  return firstString(value).replace(/\D/g, "").slice(-10);
}

export type BeneficiariesResult =
  | { status: "ok"; beneficiaries: Beneficiary[]; relations: Relation[] }
  | { status: "unauthorized" };

export async function fetchBeneficiaries(authToken: string): Promise<BeneficiariesResult> {
  const res = await upstream("https://www.medibuddy.in/WAPI/Labs/v2/FetchBenefeciary", {
    timeoutMs: USER_TIMEOUT,
    headers: { accesstoken: authToken, accept: "application/json" },
  });
  if (res.status === 401 || res.status === 403) return { status: "unauthorized" };
  if (!res.ok) throw new UpstreamError("We couldn't load your family members.", 502);

  const employee = asRecord(
    asRecord(res.json).employeeDetail ?? deepFind(res.json, "employeeDetail"),
  );
  const iwp = Array.isArray(employee.iwpBeneficiaries) ? employee.iwpBeneficiaries : [];
  const regular = Array.isArray(employee.beneficiaries) ? employee.beneficiaries : [];
  const raw = (iwp.length > 0 ? iwp : regular).map(asRecord);

  const seen = new Set<string>();
  const beneficiaries: Beneficiary[] = [];
  for (const b of raw) {
    const maid = firstString(b.maid);
    if (!maid || seen.has(maid)) continue;
    seen.add(maid);
    const relationId = Number(b.relationId);
    const dobMs = parseDotNetDate(b.dob);
    beneficiaries.push({
      maid,
      name: firstString(b.name, b.firstName),
      relation: firstString(b.aliasRelation, b.relationName),
      relationId: Number.isFinite(relationId) ? relationId : null,
      isSelf: relationId === 1,
      gender: gender(b.gender),
      dobMs,
      age: ageFrom(dobMs),
      email: firstString(b.email, employee.email),
      mobile: lastTen(firstString(b.mobileNumber, employee.mobileNumber)),
    });
  }
  beneficiaries.sort((a, b) => Number(b.isSelf) - Number(a.isSelf));

  const allowed = Array.isArray(employee.allowedRelations)
    ? (employee.allowedRelations as unknown[])
        .map(asRecord)
        .map((r) => ({
          id: Number(r.relationId ?? r.id),
          name: firstString(r.relationName, r.name, r.relation),
        }))
        .filter((r) => Number.isInteger(r.id) && r.name)
    : [];

  return {
    status: "ok",
    beneficiaries,
    relations: allowed.length > 0 ? allowed : DEFAULT_RELATIONS,
  };
}

export type AddBeneficiaryInput = {
  name: string;
  mobile: string;
  relationId: number;
  relationName: string;
  gender: "M" | "F";
  /** IST-midnight as a UTC ISO string. */
  dobIso: string;
};

export type AddBeneficiaryResult =
  | { status: "ok"; maid: string }
  | { status: "unauthorized" }
  | { status: "rejected"; message: string };

export async function addBeneficiary(authToken: string, input: AddBeneficiaryInput): Promise<AddBeneficiaryResult> {
  const res = await upstream("https://www.medibuddy.in/WAPI/Labs/v2/AddBenefeciary", {
    method: "POST",
    timeoutMs: USER_TIMEOUT,
    headers: {
      accesstoken: authToken,
      accept: "application/json",
      "content-type": "application/json;charset=UTF-8",
    },
    body: {
      relationName: input.relationName,
      name: input.name,
      dob: input.dobIso,
      mobileNumber: input.mobile,
      email: "",
      relationId: input.relationId,
      gender: input.gender,
      fetchPackages: false,
      fetchRetailPackages: false,
      aliasRelation: "",
    },
  });
  if (res.status === 401 || res.status === 403) return { status: "unauthorized" };

  const json = asRecord(res.json);
  if (json.isSuccess === false) {
    return { status: "rejected", message: firstString(json.message, json.errorMessage) || "We couldn't add this person." };
  }
  if (!res.ok) throw new UpstreamError("We couldn't add this person right now.", 502);

  const maid = firstString(deepFind(res.json, "maid"));
  if (!maid) throw new UpstreamError("We couldn't add this person right now.", 502);
  return { status: "ok", maid };
}

/** "15-03-1965" -> "1965-03-14T18:30:00.000Z", or null when invalid. */
export function istMidnightIso(ddmmyyyy: string): string | null {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(ddmmyyyy.trim());
  if (!match) return null;
  const [, dd, mm, yyyy] = match;
  const day = Number(dd);
  const month = Number(mm);
  const year = Number(yyyy);
  const utc = Date.UTC(year, month - 1, day);
  const check = new Date(utc);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    return null;
  }
  if (year < 1900) return null;
  const ms = utc - IST_OFFSET_MS;
  if (ms > Date.now()) return null;
  return new Date(ms).toISOString();
}

/* ---------------------------------------------------------------- wallet */

export async function getWalletBalance(authToken: string): Promise<number | null> {
  try {
    const res = await upstream(`${N8N}/CheckWalletBalanceWithBenef`, {
      method: "POST",
      timeoutMs: 8_000,
      headers: { accesstoken: authToken, "Content-Type": "application/json" },
      body: {},
    });
    const json = asRecord(Array.isArray(res.json) ? res.json[0] : res.json);
    if (!res.ok || json.isSuccess !== true) return null;
    const balance = Number(json.totalWalletBalance);
    return Number.isFinite(balance) ? balance : null;
  } catch {
    return null;
  }
}

/* --------------------------------------------------------------- payment */

export type InitiatedPayment = {
  orderId: string;
  key: string;
  amountPaise: number;
  notes: Record<string, unknown>;
};

export async function initiatePayment(input: {
  amount: number;
  clientOrderId: string;
  phoneNumber: string;
  userEmail: string;
}): Promise<InitiatedPayment> {
  const res = await upstream("https://payment.medibuddy.in/payments/initiate-payment", {
    method: "POST",
    timeoutMs: 15_000,
    headers: { "Content-Type": "application/json" },
    body: {
      amount: input.amount,
      clientOrderId: input.clientOrderId,
      pgName: "Razorpay",
      source: "healthverse",
      phoneNumber: input.phoneNumber,
      userEmail: input.userEmail,
      requiresPaymentPopup: true,
    },
  });
  if (!res.ok) throw new UpstreamError("The payment service didn't respond as expected.", 502);

  const html = res.text;
  const orderId = /"order_id"\s*:\s*"(order_[A-Za-z0-9]+)"/.exec(html)?.[1];
  const key = /"key"\s*:\s*"(rzp_(?:live|test)_[A-Za-z0-9]+)"/.exec(html)?.[1];
  const amount = /"amount"\s*:\s*"?(\d+)"?/.exec(html)?.[1];
  const notesRaw = /"notes"\s*:\s*(\{[^{}]*\})/.exec(html)?.[1];
  if (!orderId || !key || !amount) {
    throw new UpstreamError("The payment service didn't respond as expected.", 502);
  }
  let notes: Record<string, unknown> = {};
  if (notesRaw) {
    try {
      notes = asRecord(JSON.parse(notesRaw));
    } catch {
      notes = {};
    }
  }
  return { orderId, key, amountPaise: Number(amount), notes };
}

export async function capturePayment(amount: number, orderId: string): Promise<string | null> {
  const res = await upstream("https://payment.medibuddy.in/payments/capture-payment", {
    method: "POST",
    timeoutMs: 20_000,
    headers: { "Content-Type": "application/json" },
    body: { amount, pgReferenceId: orderId, pgName: "razorpay" },
  });
  const json = asRecord(res.json);
  const paymentId = firstString(json.pgTransactionId);
  if (json.isSuccess !== true || !/^pay_[A-Za-z0-9]+$/.test(paymentId)) return null;
  return paymentId;
}

/* ------------------------------------------------------------------- n8n */

function n8nHeaders(json = true): Record<string, string> {
  return json
    ? { "x-healthverse": requireApiKey(), "content-type": "application/json" }
    : { "x-healthverse": requireApiKey(), accept: "application/json" };
}

export async function getLatestLeadId(): Promise<number | null> {
  const res = await upstream(`${N8N}/getCultpass_leads`, {
    timeoutMs: N8N_TIMEOUT,
    headers: n8nHeaders(false),
  });
  if (!res.ok) return null;
  const source = Array.isArray(res.json) ? res.json[res.json.length - 1] : res.json;
  const id = Number(asRecord(source).id);
  return Number.isFinite(id) ? id : null;
}

export async function createLead(body: Record<string, unknown>) {
  const res = await upstream(`${N8N}/Cultpass_leads`, {
    method: "POST",
    timeoutMs: N8N_TIMEOUT,
    headers: n8nHeaders(),
    body,
  });
  return res.ok;
}

export async function punchOrder(body: Record<string, unknown>): Promise<number | null> {
  const res = await upstream(`${N8N}/Punch_order_single`, {
    method: "POST",
    timeoutMs: N8N_TIMEOUT,
    headers: n8nHeaders(),
    body,
  });
  const first = asRecord(Array.isArray(res.json) ? res.json[0] : res.json);
  const orderId = Number(first.orderId);
  if (first.isSuccess !== true || !Number.isFinite(orderId) || orderId <= 0) return null;
  return orderId;
}

export async function confirmLead(body: Record<string, unknown>) {
  const res = await upstream(`${N8N}/post_Cultpass_leadsbyID`, {
    method: "POST",
    timeoutMs: N8N_TIMEOUT,
    headers: n8nHeaders(),
    body,
  });
  return res.ok;
}

export async function sendWhatsAppConfirmation(body: Record<string, unknown>) {
  const res = await upstream(`${N8N}/hv_wa_comms`, {
    method: "POST",
    timeoutMs: N8N_TIMEOUT,
    headers: n8nHeaders(),
    body,
  });
  return res.ok;
}

export { IST_OFFSET_MS };
