const FIELD_IDS: Record<string, string> = {
  name: "contact-name",
  email: "contact-email",
  message: "contact-message",
};

interface ContactPayload {
  ok: boolean;
  message?: string;
  errors?: Record<string, string>;
}

const setStatus = (root: HTMLElement, message: string) => {
  const status = root.querySelector<HTMLElement>("[data-contact-status]");
  if (status) status.textContent = message;
};

const clearNotice = (root: HTMLElement) => {
  const notice = root.querySelector<HTMLElement>("[data-contact-notice]");
  if (notice) notice.hidden = true;

  const message = root.querySelector<HTMLElement>("[data-contact-notice-message]");
  if (message) message.textContent = "";
};

/*
 * Server failures with no field errors (429, 500, 503, a dropped connection)
 * used to land only in the sr-only live region, so a sighted visitor saw the
 * form reset with no result. The notice is the visible half; the live region
 * still carries the announcement.
 */
const showNotice = (root: HTMLElement, message: string) => {
  const notice = root.querySelector<HTMLElement>("[data-contact-notice]");
  const body = root.querySelector<HTMLElement>("[data-contact-notice-message]");

  if (body) body.textContent = message;
  setStatus(root, message);

  if (notice) {
    notice.hidden = false;
    notice.focus();
  }
};

const clearErrors = (root: HTMLElement) => {
  root.querySelectorAll<HTMLElement>("[data-contact-summary]").forEach((summary) => {
    summary.hidden = true;
  });

  const list = root.querySelector<HTMLElement>("[data-contact-summary-list]");
  if (list) list.replaceChildren();

  root.querySelectorAll<HTMLElement>("[data-contact-error]").forEach((error) => {
    error.textContent = "";
    error.hidden = true;
  });

  root.querySelectorAll<HTMLElement>("[data-contact-field]").forEach((field) => {
    field.removeAttribute("aria-invalid");
  });

  clearNotice(root);
};

const showErrors = (root: HTMLElement, errors: Record<string, string>) => {
  const summary = root.querySelector<HTMLElement>("[data-contact-summary]");
  const list = root.querySelector<HTMLElement>("[data-contact-summary-list]");

  if (summary && list) {
    list.replaceChildren(
      ...Object.entries(errors).map(([field, message]) => {
        const item = document.createElement("li");
        const id = FIELD_IDS[field];
        const input = id ? document.getElementById(id) : null;

        if (input) {
          const link = document.createElement("a");
          link.href = `#${id}`;
          link.textContent = message;
          link.addEventListener("click", (event) => {
            event.preventDefault();
            input.focus();
          });
          item.appendChild(link);
        } else {
          item.textContent = message;
        }

        return item;
      }),
    );
    summary.hidden = false;
  }

  let first: HTMLElement | null = null;

  Object.entries(errors).forEach(([field, message]) => {
    const id = FIELD_IDS[field];
    const input = id ? document.getElementById(id) : null;
    const error = root.querySelector<HTMLElement>(`[data-contact-error="${field}"]`);

    if (error) {
      error.textContent = message;
      error.hidden = false;
    }
    if (input) {
      input.setAttribute("aria-invalid", "true");
      first ??= input;
    }
  });

  (first ?? summary)?.focus();
};

const init = () => {
  document.querySelectorAll<HTMLFormElement>("[data-contact-form-el]").forEach((form) => {
    if (form.dataset.contactReady) return;

    const root = form.closest<HTMLElement>("[data-contact]");
    if (!root) return;

    form.dataset.contactReady = "true";

    const submit = form.querySelector<HTMLButtonElement>("[data-contact-submit]");
    const submitLabel = submit?.textContent ?? "";
    const success = root.querySelector<HTMLElement>("[data-contact-success]");
    const elapsed = form.querySelector<HTMLInputElement>("[data-contact-elapsed]");
    const openedAt = performance.now();

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (form.dataset.contactPending === "true") return;

      clearErrors(root);
      form.dataset.contactPending = "true";
      if (submit) {
        submit.disabled = true;
        submit.textContent = "Sending…";
      }
      form.setAttribute("aria-busy", "true");
      setStatus(root, "Sending your message…");
      if (elapsed) elapsed.value = String(Math.round(performance.now() - openedAt));

      try {
        const response = await fetch(form.action, {
          method: "POST",
          body: new FormData(form),
          headers: { accept: "application/json" },
        });

        const payload = (await response.json().catch(() => null)) as ContactPayload | null;

        if (response.ok && payload?.ok) {
          const message = root.querySelector<HTMLElement>("[data-contact-success-message]");
          if (message)
            message.textContent = payload.message ?? "Thanks, your message is on its way.";

          form.hidden = true;
          setStatus(root, "");
          if (success) {
            success.hidden = false;
            success.focus();
          }
          return;
        }

        const errors = payload?.errors;
        if (errors && Object.keys(errors).length > 0) {
          showErrors(root, errors);
          setStatus(root, "Your message was not sent.");
          return;
        }

        showNotice(
          root,
          payload?.message ?? "Something went wrong sending that. Please try again, or email me.",
        );
      } catch {
        showNotice(root, "Couldn't reach the server. Check your connection, or email me instead.");
      } finally {
        form.dataset.contactPending = "false";
        form.removeAttribute("aria-busy");
        if (submit) {
          submit.disabled = false;
          submit.textContent = submitLabel;
        }
      }
    });
  });
};

export const initContactForm = () => {
  init();
};
