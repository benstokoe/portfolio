import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

import {
  buildEmail,
  clientIp,
  type ContactErrors,
  isLikelyBot,
  readSubmission,
  recordSubmission,
  validateSubmission,
} from "@/lib/contact";
import { getSite } from "@/lib/content";

export const prerender = false;

const HTML_TYPES = ["application/x-www-form-urlencoded", "multipart/form-data"];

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
    <title>${title} | Ben Stokoe</title>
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
      <h1>${heading}</h1>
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

  if (payload.ok) {
    return new Response(
      shell(
        "Message sent",
        "Message sent",
        `<p>${payload.message}</p><p>I'll reply by email, usually within two working days.</p>`,
      ),
      { status, headers: { ...noStore, "content-type": "text/html; charset=utf-8" } },
    );
  }

  const list = Object.values(payload.errors ?? {})
    .map((error) => `<li>${error}</li>`)
    .join("");

  return new Response(
    shell(
      "Message not sent",
      "Message not sent",
      `<p>${payload.message}</p>${list ? `<ul>${list}</ul>` : ""}
      <p>You can also email me directly at <a href="mailto:${email}">${email}</a>.</p>`,
    ),
    { status, headers: { ...noStore, "content-type": "text/html; charset=utf-8" } },
  );
};

export const GET: APIRoute = () =>
  new Response("Method Not Allowed", { status: 405, headers: { ...noStore, allow: "POST" } });

export const POST: APIRoute = async ({ request }) => {
  const { email } = (await getSite()).data;

  const contentType = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (!HTML_TYPES.includes(contentType)) {
    return respond(request, { ok: false, message: "Unsupported content type." }, 415);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return respond(request, { ok: false, message: "Could not read that form." }, 400);
  }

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
      { ok: false, message: "That's a few messages in a short space of time. Try again in ten minutes." },
      429,
    );
  }

  const binding = env?.EMAIL;
  const to = env?.CONTACT_TO;
  const from = env?.CONTACT_FROM;

  if (!binding || !to || !from) {
    console.warn("[contact] Email sending is not configured; payload was", {
      to: to ?? null,
      from: from ?? null,
      name: submission.name,
      email: submission.email,
      message: submission.message.slice(0, 200),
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

  try {
    const { subject, text, html } = buildEmail(submission);
    const result = await binding.send({
      to,
      from,
      replyTo: { email: submission.email, name: submission.name },
      subject,
      text,
      html,
    });

    console.warn("contact: message sent", { messageId: result.messageId });
    return respond(request, { ok: true, message: "Thanks, your message is on its way." }, 200);
  } catch (error) {
    const code = error instanceof Error && "code" in error ? String(error.code) : "unknown";
    console.error("contact: send failed", code, error instanceof Error ? error.message : error);

    return respond(
      request,
      {
        ok: false,
        message: `Something went wrong sending that. Please try again, or email me at ${email}.`,
      },
      500,
    );
  }
};
