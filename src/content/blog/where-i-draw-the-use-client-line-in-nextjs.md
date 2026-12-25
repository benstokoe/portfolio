---
title: "Where I draw the use client line in Next.js"
publishDate: "2026-12-25"
image: "../../assets/blog/where-i-draw-the-use-client-line-in-nextjs-cover.png"
imageAlt: "Cover diagram of the Next.js server and client boundary: a server page passing serialisable props to a small use client QtyPicker"
tags:
  - "React"
  - "Next.js"
  - "Server Components"
metaTitle: "Where to put use client in Next.js"
metaDescription: "How to split a Next.js page between server and client components: fetch on the server, push use client down to small leaves and keep props serialisable."
---

In 2015 I wrote about [rendering React on the server with Node and Express](/blog/isomorphic-react-with-nodeexpress). The idea was simple: render to a string, send the HTML, let React take over in the browser. The line between server and client was around the whole app, and you either had it or you didn't.

Next.js has spent the years since moving that line from the app to the component. That's a better place for it. It also means there is now a decision to make in every file, and I've seen it made badly more than once.

This is the rule I use, and the code I'd write to follow it.

## The mistake: use client at the top of the page

You need one `useState` for a quantity picker. The quickest fix is to put `"use client"` at the top of the page file and carry on.

```tsx title="app/products/[slug]/page.tsx"
"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

type Product = { name: string; description: string };

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    fetch(`/api/products/${slug}`)
      .then((res) => res.json())
      .then(setProduct);
  }, [slug]);

  if (!product) return <p>Loading…</p>;

  return (
    <main>
      <h1>{product.name}</h1>
      <p>{product.description}</p>
      <input
        type="number"
        min={1}
        value={quantity}
        onChange={(event) => setQuantity(Number(event.target.value))}
      />
    </main>
  );
}
```

It works. It's also the old single page app with a nicer folder structure. The product name, the one thing a search engine and a slow phone both want first, now arrives after the JavaScript, after the fetch, after a spinner.

And the directive is not just for the one file. A `"use client"` file marks the edge of the module graph: everything it imports is bundled for the browser too. Put it at the top of a page and the whole tree goes with it.

![Diagram comparing use client on the whole page against use client on a single QtyPicker leaf component](../../assets/blog/where-i-draw-the-use-client-line-in-nextjs-tree.png)

## Fetch on the server, interact at the leaf

Here's the same page split in two. First, the page stays a server component and does the fetching:

```tsx title="app/products/[slug]/page.tsx"
import { notFound } from "next/navigation";

import { getProduct } from "@/lib/products";

import { AddToBasket } from "./add-to-basket";

type Props = { params: Promise<{ slug: string }> };

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) notFound();

  return (
    <main>
      <h1>{product.name}</h1>
      <p>{product.description}</p>
      <AddToBasket sku={product.sku} />
    </main>
  );
}
```

The data function lives in a plain module. I add one line to it that has saved me a lot of grief:

```ts title="lib/products.ts"
import "server-only";

export type Product = {
  sku: string;
  name: string;
  description: string;
};

export async function getProduct(slug: string): Promise<Product | null> {
  const res = await fetch(`${process.env.CATALOGUE_URL}/products/${slug}`, {
    next: { revalidate: 300 },
  });

  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Catalogue request failed: ${res.status}`);

  return res.json();
}
```

(`CATALOGUE_URL` is made up, so swap in whatever your API is.)

`server-only` makes the build fail if a client component ever imports this file, directly or through three layers of helpers. Without it, the failure is a leaked environment variable or a confusing error about `fs` in the browser. With it, the error shows up at build time and names the file.

Then the interactive part, which is the only thing that needs the browser:

```tsx title="app/products/[slug]/add-to-basket.tsx"
"use client";

import { useState, useTransition } from "react";

import { addToBasket } from "./actions";

export function AddToBasket({ sku }: { sku: string }) {
  const [quantity, setQuantity] = useState(1);
  const [pending, startTransition] = useTransition();

  return (
    <div>
      <input
        type="number"
        min={1}
        value={quantity}
        aria-label="Quantity"
        onChange={(event) => setQuantity(Number(event.target.value))}
      />
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => addToBasket(sku, quantity))}
      >
        {pending ? "Adding…" : "Add to basket"}
      </button>
    </div>
  );
}
```

```ts title="app/products/[slug]/actions.ts"
"use server";

export async function addToBasket(sku: string, quantity: number) {
  // validate quantity, then talk to the basket service
}
```

The server component sends HTML for the heading and description. The client component ships only the code for a number input and a button. If the product page grows a reviews section and a related products carousel, none of that touches the bundle unless it actually needs state.

## What can cross the line

Props from a server component to a client one have to be serialisable. Strings, numbers, plain objects and arrays are fine. Functions are not, and the error says so:

```tsx
// Server component
<AddToBasket sku={product.sku} onAdded={() => console.log("added")} />
```

React will tell you functions cannot be passed directly to client components unless they are marked with `"use server"`. That's the framework being right. The callback has no way to travel over the wire, so either move that logic into the client component or make it a server action like `addToBasket` above.

I use the same test for class instances and anything with methods. If I couldn't put it in `JSON.stringify` and get it back, it stays on its side of the line. Dates are the usual one. Format them on the server, or pass an ISO string and let the leaf decide.

## Providers without dragging everything in

The place people tend to give up is context. A basket provider needs state, so it has to be a client component, so everything inside it must be too. Except it doesn't.

```tsx title="app/basket-provider.tsx"
"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type BasketContextValue = {
  count: number;
  add: (quantity: number) => void;
};

const BasketContext = createContext<BasketContextValue | null>(null);

export function BasketProvider({ children }: { children: ReactNode }) {
  const [count, setCount] = useState(0);

  return (
    <BasketContext value={{ count, add: (quantity) => setCount((current) => current + quantity) }}>
      {children}
    </BasketContext>
  );
}

export function useBasket() {
  const value = useContext(BasketContext);
  if (!value) throw new Error("useBasket must be used inside BasketProvider");
  return value;
}
```

```tsx title="app/layout.tsx"
import type { ReactNode } from "react";

import { BasketProvider } from "./basket-provider";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB">
      <body>
        <BasketProvider>{children}</BasketProvider>
      </body>
    </html>
  );
}
```

`children` is passed in as a prop, so the server has already rendered those components before the provider ever sees them. The provider wraps them without pulling them into the client bundle. (`<BasketContext value>` without `.Provider` is React 19. On 18, use `<BasketContext.Provider value>`.)

## Libraries that need the browser

Animation libraries are the other common reason for a client leaf. Framer Motion is in the stack list on [Crafty Party Box v2](/work/crafty-party-box-v2), alongside Next.js, and it's a good example of the pattern: the motion needs the browser, the content inside it doesn't.

```tsx title="components/fade-in.tsx"
"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

export function FadeIn({ children }: { children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      {children}
    </motion.div>
  );
}
```

Wrap it around server-rendered content and you get the animation without turning the content into client code. One small component, one directive.

## How I check I've got it right

`next build` prints a table of routes with their first-load JavaScript. I read it before and after any change like this. If a page I thought was mostly static is heavier than expected, there is almost always a `"use client"` too high up.

My checklist, in order:

- Can this component be a server component? If it doesn't use state, effects, event handlers or browser APIs, yes.
- If not, what is the smallest piece that needs the browser? Extract that.
- Does anything crossing the line need to be a function? Make it a server action or move it.
- Does the data module have `server-only` on it?

None of this is clever. It's the same instinct as the 2015 post, applied one component at a time rather than one app at a time. Decide what the server can do for the user before they've downloaded anything, and only ship JavaScript for what's left.
