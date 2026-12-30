---
name: "A Major Key"
metaTitle: "A Major Key: Astro site with Sanity Studio | Ben Stokoe"
metaDescription: "Astro marketing site for A Major Key with an embedded Sanity Studio managing services, team and case studies, deployed on Vercel."
description: "Marketing site for A Major Key, a commercial partner for producers of immersive, competitive socialising and experiential entertainment, built with Astro and an embedded Sanity Studio."
role: "Full Stack Developer"
technologies: "Astro, Sanity, Tailwind CSS, TypeScript, Vercel"
date: "2026-12-01"
order: 13
url: "https://a-major-key.vercel.app"
image: "../../assets/projects/a-major-key.png"
imageAlt: "A Major Key Desktop image"
---

A Major Key is Rich Major's sales and commercial partner practice for producers of immersive, competitive socialising and experiential entertainment, with credits including The Traitors: Live Experience, The Great Gatsby and Peaky Blinders: The Rise. I built the marketing site in Astro and deployed it to Vercel, embedding a Sanity Studio at /studio so services, team members and case studies are managed in the CMS rather than in code. Content fetching falls back cleanly when Sanity environment variables are missing, so the static build survives a misconfigured or unconfigured dataset, and the interface is styled in Tailwind CSS v4 against a custom theme.
