export const CONTACT_LIMITS = {
  name: 80,
  email: 254,
  message: 4000,
  messageMin: 10,
} as const;

export const RATE_LIMIT = {
  windowMs: 10 * 60 * 1000,
  max: 3,
} as const;

const MIN_FILL_MS = 2000;

export type ContactField = "name" | "email" | "message";
export type ContactErrors = Partial<Record<ContactField, string>>;

export interface ContactSubmission {
  name: string;
  email: string;
  message: string;
}

// Quotes, angle brackets, commas, semicolons and backslashes are excluded from
// both sides so a header-safe address cannot be rejected when it is routed.
const emailPattern = /^[^\s@"'<>,;:\\]+@[^\s@"'<>,;:\\]+\.[^\s@"'<>,;:\\]{2,}$/;

// Must also be listed in the EMAIL binding's allowed_destination_addresses, and
// the only address guaranteed to be verified, so parsing falls back to it.
export const VERIFIED_DESTINATION = "benstokoe1@googlemail.com";

// CONTACT_TO is a comma-separated list. Anything that is not a single address is
// dropped, and an empty or wholly unusable value fails closed to the one verified
// destination rather than sending nowhere.
export const parseRecipients = (value: string | undefined | null): string[] => {
  const seen = new Set<string>();
  const recipients: string[] = [];

  for (const entry of (value ?? "").split(/[,\s]+/)) {
    if (!emailPattern.test(entry)) continue;

    const key = entry.toLowerCase();
    if (seen.has(key)) continue;

    seen.add(key);
    recipients.push(entry);
  }

  return recipients.length > 0 ? recipients : [VERIFIED_DESTINATION];
};

const singleLine = (value: FormDataEntryValue | null) =>
  typeof value === "string" ? value.replace(/[\r\n\t]+/g, " ").trim() : "";

export const readSubmission = (form: FormData): ContactSubmission => {
  const message = form.get("message");

  return {
    name: singleLine(form.get("name")),
    email: singleLine(form.get("email")),
    message: typeof message === "string" ? message.trim() : "",
  };
};

export const validateSubmission = (submission: ContactSubmission) => {
  const errors: ContactErrors = {};

  if (!submission.name) errors.name = "Enter your name.";
  else if (submission.name.length > CONTACT_LIMITS.name)
    errors.name = `Keep your name under ${CONTACT_LIMITS.name} characters.`;

  if (!submission.email) errors.email = "Enter your email address.";
  else if (submission.email.length > CONTACT_LIMITS.email)
    errors.email = `Keep your email under ${CONTACT_LIMITS.email} characters.`;
  else if (!emailPattern.test(submission.email))
    errors.email = "Enter an email address I can reply to.";

  if (!submission.message) errors.message = "Enter a message.";
  else if (submission.message.length < CONTACT_LIMITS.messageMin)
    errors.message = `Tell me a little more — at least ${CONTACT_LIMITS.messageMin} characters.`;
  else if (submission.message.length > CONTACT_LIMITS.message)
    errors.message = `Keep your message under ${CONTACT_LIMITS.message} characters.`;

  return { submission, errors, valid: Object.keys(errors).length === 0 };
};

export const isLikelyBot = (form: FormData) => {
  const trap = form.get("website");
  if (typeof trap === "string" && trap.trim() !== "") return true;

  // The page reports how long the form was open, measured with performance.now
  // at submit minus page load, so a visitor's wall clock (or a skewed one) never
  // decides this. It is a soft signal only: recordSubmission's sliding window is
  // the limit that actually holds.
  const elapsedMs = Number(form.get("elapsedMs"));
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return false;

  return elapsedMs < MIN_FILL_MS;
};

export const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const oneLine = (text: string) => text.replace(/[\r\n]+/g, " ");

export const buildEmail = (submission: ContactSubmission) => {
  const { name, email, message } = submission;
  const subject = `Contact form: ${oneLine(name).slice(0, 60)}`;
  const sentAt = new Date().toISOString();

  const text = [
    "New message from the website contact form.",
    "",
    `Name:  ${oneLine(name)}`,
    `Email: ${email}`,
    `Sent:  ${sentAt}`,
    "",
    "Message:",
    message,
    "",
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f6f4f2;font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;color:#1f1d2e;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px;">
      <p style="margin:0 0 4px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#6f6a7d;">Website contact form</p>
      <h1 style="margin:0 0 20px;font-size:22px;line-height:1.3;">New message from ${escapeHtml(oneLine(name))}</h1>
      <p style="margin:0 0 4px;font-size:14px;color:#6f6a7d;">Reply to</p>
      <p style="margin:0 0 20px;font-size:16px;"><a href="mailto:${escapeHtml(email)}" style="color:#7d5bb8;">${escapeHtml(email)}</a></p>
      <p style="margin:0 0 4px;font-size:14px;color:#6f6a7d;">Sent</p>
      <p style="margin:0 0 20px;font-size:16px;">${escapeHtml(sentAt)}</p>
      <hr style="border:none;border-top:1px solid #e6e2ee;margin:20px 0;" />
      <div style="font-size:16px;line-height:1.6;white-space:pre-wrap;">${escapeHtml(message)}</div>
    </div>
  </body>
</html>`;

  return { subject, text, html };
};

const hashIp = async (ip: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
};

export const clientIp = (request: Request) =>
  request.headers.get("cf-connecting-ip") ??
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
  "local";

interface RateBucket {
  stamps: number[];
}

const buckets = new Map<string, RateBucket>();

// Best effort: the bucket lives in the Worker isolate, so limits are per isolate
// rather than per account. Honeypot and timing checks cover the rest.
//
// A sliding window, not a fixed one: every timestamp older than the window is
// dropped, so three at 09:59 and three at 10:00 still total six in ten minutes.
export const recordSubmission = async (ip: string) => {
  const now = Date.now();

  if (buckets.size > 500) {
    buckets.forEach((bucket, key) => {
      bucket.stamps = bucket.stamps.filter((stamp) => now - stamp < RATE_LIMIT.windowMs);
      if (bucket.stamps.length === 0) buckets.delete(key);
    });
  }

  const key = await hashIp(ip);
  const stamps = (buckets.get(key)?.stamps ?? []).filter(
    (stamp) => now - stamp < RATE_LIMIT.windowMs,
  );
  stamps.push(now);
  buckets.set(key, { stamps });

  return { allowed: stamps.length <= RATE_LIMIT.max };
};
