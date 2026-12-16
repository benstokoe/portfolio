/// <reference types="@cloudflare/workers-types" />
/// <reference types="astro/client" />

declare namespace Cloudflare {
  interface Env {
    EMAIL?: SendEmail;
    CONTACT_FROM?: string;
    CONTACT_TO?: string;
  }
}
