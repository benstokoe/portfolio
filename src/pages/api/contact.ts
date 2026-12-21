import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

import {
  buildEmail,
  clientIp,
  type ContactErrors,
  escapeHtml,
  isLikelyBot,
  parseRecipients,
  readSubmission,
  recordSubmission,
  validateSubmission,
} from "@/lib/contact";
import { getSite } from "@/lib/content";

export const prerender = false;

const HTML_TYPES = ["application/x-www-form-urlencoded", "multipart/form-data"];

// 4000-char message plus name, email and envelope: 32 KB is comfortably above
// any honest submission and well below anything worth buffering.
const MAX_BODY_BYTES = 32 * 1024;

const wantsJson = (request: Request) =>
  (request.headers.get("accept") ?? "").includes("application/json");

const noStore = { "cache-control": "no-store" };

interface Payload {
  ok: boolean;
  message: string;
  errors?: ContactErrors;
}

const shell = (title: string, heading: string, body: string) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>${escapeHtml(title)} | Ben Stokoe</title>
    <style>
      :root {
        color-scheme: dark;
        --page: #191724;
        --panel: #1f1d2e;
        --edge: #26233a;
        --ink: #e0def4;
        --heading: #f6c177;
        --link: #c4a7e7;
        --back: #9ccfd8;
      }
      @media (prefers-color-scheme: light) {
        :root {
          color-scheme: light;
          --page: #faf4ed;
          --panel: #fffaf3;
          --edge: #e2d7cb;
          --ink: #575279;
          --heading: #a65e00;
          --link: #7c6794;
          --back: #3a7883;
        }
      }
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        padding: 2rem 1rem;
        background: var(--page);
        color: var(--ink);
        font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
        font-weight: 300;
        line-height: 1.6;
      }
      main {
        width: 100%;
        max-width: 34rem;
        background: var(--panel);
        border: 1px solid var(--edge);
        border-radius: 1.25rem;
        padding: 2rem;
      }
      h1 { margin: 0 0 0.75rem; font-size: 1.9rem; line-height: 1.2; font-weight: 700; color: var(--heading); }
      p { margin: 0 0 1rem; }
      ul { margin: 0 0 1rem; padding-left: 1.25rem; }
      a { color: var(--link); }
      .back { display: inline-block; margin-top: 0.5rem; color: var(--back); font-weight: 500; }
    </style>
  </head>
  <body>
    <main>
      <h1>${escapeHtml(heading)}</h1>
      ${body}
      <a class="back" href="/contact">Back to contact</a>
    </main>
  </body>
</html>`;

const respond = async (request: Request, payload: Payload, status: number) => {
  if (wantsJson(request)) {
    return new Response(JSON.stringify(payload), {
      status,
      headers: { ...noStore, "content-type": "application/json; charset=utf-8" },
    });
  }

  const { email } = (await getSite()).data;
  const mailto = `<a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>`;

  if (payload.ok) {
    return new Response(
      shell(
        "Message sent",
        "Message sent",
        `<p>${escapeHtml(payload.message)}</p><p>I'll reply by email, usually within two working days.</p>`,
      ),
      { status, headers: { ...noStore, "content-type": "text/html; charset=utf-8" } },
    );
  }

  const list = Object.values(payload.errors ?? {})
    .map((error) => `<li>${escapeHtml(error)}</li>`)
    .join("");

  return new Response(
    shell(
      "Message not sent",
      "Message not sent",
      `<p>${escapeHtml(payload.message)}</p>${list ? `<ul>${list}</ul>` : ""}
      <p>You can also email me directly at ${mailto}.</p>`,
    ),
    { status, headers: { ...noStore, "content-type": "text/html; charset=utf-8" } },
  );
};

/*
 * Browsers always send Sec-Fetch-Site, and an Origin on a cross-site POST, so a
 * same-origin visitor passes and another site's page does not. A direct request
 * from curl or a test script sends neither header and is allowed through, which
 * is how the contact route is exercised by hand.
 */
const isCrossSite = (request: Request) => {
  const site = request.headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin" && site !== "none") return true;

  const origin = request.headers.get("origin");
  if (origin !== null && origin !== new URL(request.url).origin) return true;

  return false;
};

type FormRead = { ok: true; form: FormData } | { ok: false; status: 400 | 413 };

/*
 * request.formData() buffers whatever it is given, so the body is read here in
 * capped chunks first. The content-length check turns away the common case
 * before a byte is read; the running total catches a chunked upload.
 */
const readLimitedForm = async (request: Request): Promise<FormRead> => {
  const declared = Number(request.headers.get("content-length") ?? "");
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return { ok: false, status: 413 };

  const body = request.body;
  if (!body) return { ok: false, status: 400 };

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => undefined);
      return { ok: false, status: 413 };
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const contentType = request.headers.get("content-type") ?? "";
    return {
      ok: true,
      form: await new Response(bytes, { headers: { "content-type": contentType } }).formData(),
    };
  } catch {
    return { ok: false, status: 400 };
  }
};

export const GET: APIRoute = () =>
  new Response("Method Not Allowed", { status: 405, headers: { ...noStore, allow: "POST" } });

export const POST: APIRoute = async ({ request }) => {
  const { email } = (await getSite()).data;

  if (isCrossSite(request)) {
    return respond(request, { ok: false, message: "Cross-site form posts are not accepted." }, 403);
  }

  const contentType = (request.headers.get("content-type") ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  if (!HTML_TYPES.includes(contentType)) {
    return respond(request, { ok: false, message: "Unsupported content type." }, 415);
  }

  const read = await readLimitedForm(request);
  if (!read.ok) {
    return read.status === 413
      ? respond(
          request,
          { ok: false, message: "That form was too large to send. Please keep it under 32 KB." },
          413,
        )
      : respond(request, { ok: false, message: "Could not read that form." }, 400);
  }

  const form = read.form;

  if (isLikelyBot(form)) {
    console.warn("contact: submission dropped by spam checks");
    return respond(request, { ok: true, message: "Thanks, your message is on its way." }, 200);
  }

  const { submission, errors, valid } = validateSubmission(readSubmission(form));
  if (!valid) {
    return respond(
      request,
      {
        ok: false,
        message: "Please check the highlighted fields and send again.",
        errors,
      },
      400,
    );
  }

  const rate = await recordSubmission(clientIp(request));
  if (!rate.allowed) {
    return respond(
      request,
      {
        ok: false,
        message: "That's a few messages in a short space of time. Try again in ten minutes.",
      },
      429,
    );
  }

  const binding = env?.EMAIL;
  const from = env?.CONTACT_FROM;
  const recipients = parseRecipients(env?.CONTACT_TO);

  if (!binding || !from) {
    // Field lengths only: the payload itself is the visitor's, and Workers logs
    // are retained.
    console.warn("[contact] Email sending is not configured; submission dropped", {
      recipients: recipients.length,
      from: from ?? null,
      lengths: {
        name: submission.name.length,
        email: submission.email.length,
        message: submission.message.length,
      },
    });

    return respond(
      request,
      {
        ok: false,
        message: `Email sending isn't configured on this deployment yet, so nothing was sent. Please email me at ${email}.`,
      },
      503,
    );
  }

  const failed = () =>
    respond(
      request,
      {
        ok: false,
        message: `Something went wrong sending that. Please try again, or email me at ${email}.`,
      },
      500,
    );

  try {
    const { subject, text, html } = buildEmail(submission);
    const message = {
      from,
      replyTo: { email: submission.email, name: submission.name },
      subject,
      text,
      html,
    };

    // One message per recipient rather than a single send with an array, so an
    // unverified destination fails only its own delivery instead of the whole
    // submission. The request succeeds only when every send does.
    const results = await Promise.allSettled(
      recipients.map((recipient) => binding.send({ ...message, to: recipient })),
    );

    const failures = results.flatMap((result, index) =>
      result.status === "rejected"
        ? [
            {
              index,
              code:
                result.reason instanceof Error && "code" in result.reason
                  ? String(result.reason.code)
                  : "unknown",
            },
          ]
        : [],
    );

    if (failures.length > 0) {
      // Recipient indexes and error codes only: addresses never reach the log.
      console.error("contact: send failed", { recipients: recipients.length, failures });
      return failed();
    }

    console.warn("contact: message sent", {
      messages: results.length,
      messageIds: results.flatMap((result) =>
        result.status === "fulfilled" ? [result.value.messageId] : [],
      ),
    });
    return respond(request, { ok: true, message: "Thanks, your message is on its way." }, 200);
  } catch (error) {
    const code = error instanceof Error && "code" in error ? String(error.code) : "unknown";
    console.error("contact: send failed", code, error instanceof Error ? error.message : error);
    return failed();
  }
};
