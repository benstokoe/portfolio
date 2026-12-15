import type { APIRoute } from "astro";
import { getEntry } from "astro:content";
import { env } from "cloudflare:workers";

import { addVote } from "@/lib/votes";

export const prerender = false;

export const POST: APIRoute = async ({ params }) => {
  const post = params.uid ? await getEntry("blog", params.uid) : undefined;
  if (!post) return new Response(null, { status: 404 });

  const votes = await addVote(env?.DB, post.id);
  return Response.json({ votes });
};
