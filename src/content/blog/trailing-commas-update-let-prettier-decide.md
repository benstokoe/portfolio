---
title: "Trailing commas, updated: let the formatter decide"
publishDate: "2026-12-31"
image: "../../assets/blog/trailing-commas-update-let-prettier-decide-cover.png"
imageAlt: "Cover diff schematic of Prettier formatting a trailing comma while ESLint leaves comma-dangle off"
tags:
  - "Javascript"
  - "ESLint"
  - "Code Review"
metaTitle: "Trailing commas and linting, updated"
metaDescription: "An update to my trailing comma post: why a formatter should own commas, what ESLint should still catch, and the lint config I use on this site."
---

In 2017 I wrote about [trailing commas](/blog/trailing-comma-or-no-trailing-comma). The short version: turn on `comma-dangle`, because a trailing comma means adding a line to an object only changes one line in the git diff.

I stand by that. I just wouldn't do it the same way now.

## The argument still holds

Here's the diff without a trailing comma, adding `final` to the end of an object:

```diff
 const object = {
   first: "hello",
-  last: "goodbye"
+  last: "goodbye",
+  final: "the end"
 };
```

And with one:

```diff
 const object = {
   first: "hello",
   last: "goodbye",
+  final: "the end",
 };
```

Same change. Three lines of noise against one. The `last` line is flagged as modified in the first version even though nothing about it changed, and the reviewer has to read it to check. Multiply that by a few hundred lines and a few reviewers and it adds up.

Nothing about that has changed. The tooling around it has.

## ESLint stopped being the right place

`comma-dangle` is a formatting rule. It has no opinion about whether your code works, only about how it's laid out. ESLint agreed with that eventually: the rule has been deprecated since v8.53.0, and the docs point you at ESLint Stylistic if you still want it.

The usual setup these days has the formatter doing the layout and ESLint doing everything else. On this site that's Prettier plus [eslint-config-prettier](https://github.com/prettier/eslint-config-prettier), which switches off every ESLint rule that Prettier might fight with. You can see it in the config:

```js title="eslint.config.js"
import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import tseslint from "typescript-eslint";

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  // my own rules go after this
);
```

Prettier 3 defaults to `trailingComma: "all"`, so I don't set it. The whole Prettier config for this repo is two lines:

```json title=".prettierrc"
{
  "singleQuote": false,
  "printWidth": 100
}
```

Give Prettier the unfixed version of that object from earlier and it hands back this:

```js
const object = {
  first: "hello",
  last: "goodbye",
};
```

Nobody argued about it. Nobody had to remember. That's the improvement over 2017: the rule used to depend on everyone having it switched on and running it, and now the file is simply formatted on save.

## What ESLint is for

Once the formatter owns layout, the lint config can be about things that are actually wrong. This is the rules block from this site:

```js title="eslint.config.js"
rules: {
  quotes: ["error", "double", { avoidEscape: true }],
  "simple-import-sort/imports": "warn",
  "simple-import-sort/exports": "warn",
  "no-duplicate-imports": "warn",
  "no-console": ["error", { allow: ["warn", "error"] }],
  "@typescript-eslint/no-unused-vars": ["error"],
  "@typescript-eslint/no-non-null-assertion": "off",
  "@typescript-eslint/ban-ts-comment": "off",
  "no-shadow": "off",
  "@typescript-eslint/no-shadow": ["error"],
},
```

That's a short list, and every line is there for a reason I could defend in a review:

- `no-unused-vars` catches the leftover import after a refactor.
- `no-console` stops a debugging `console.log` reaching production, while allowing `warn` and `error` for things I do want logged.
- `no-shadow` (the TypeScript-aware version, with the base rule switched off so they don't double report) catches the variable that quietly hides another one with the same name.
- `no-duplicate-imports` and `simple-import-sort` keep import blocks boring.

Here's what it looks like when something is wrong. This is a scratch file with an unused import, an unused `z`, and a stray log:

```ts title="src/lib/scratch.ts"
import { z } from "astro/zod";
import { format } from "date-fns";

export const total = (prices: number[]) => {
  console.log(prices);
  return prices.reduce((sum, price) => sum + price, 0);
};
```

```text
  1:10  error  'z' is defined but never used                                                      @typescript-eslint/no-unused-vars
  2:10  error  'format' is defined but never used                                                 @typescript-eslint/no-unused-vars
  5:3   error  Unexpected console statement. Only these console methods are allowed: warn, error  no-console

✖ 3 problems (3 errors, 0 warnings)
```

Three comments a reviewer would have had to write. Instead they never get written.

## Two things I'd flag in my own config

The first is the `quotes` rule. I said eslint-config-prettier turns off formatting rules, and it does, mostly. `quotes` is one of the rules it treats as a special case: it's off by default, and you can switch it back on as long as your options match what Prettier does. I've done that, with double quotes, because that's what the Prettier config says too.

It works. It's also two tools holding the same opinion in two files, which is fine on the day you set it up and is how you get a surprise on the day someone changes one of them. If I were being strict I'd delete the ESLint rule and let Prettier own quotes completely.

The second is `warn`. Import sorting is set to `"warn"`, and the lint script is plain `eslint .`. Warnings print but don't change the exit code, so here's what happens when the imports are out of order:

```text
  1:1  warning  Run autofix to sort these imports!  simple-import-sort/imports

✖ 1 problem (0 errors, 1 warning)
```

The command still exits `0`. Add `--max-warnings 0` and the same file exits with an error:

```bash
pnpm exec eslint --max-warnings 0 .
```

```text
ESLint found too many warnings (maximum: 0).
```

If a rule is worth a warning, decide whether you mean it. A warning nobody has to fix is a suggestion, and a codebase accumulates suggestions until nobody reads the output. Either make the rule an error or take it out. On this site I'd change that lint script.

## What this has to do with code review

The 2017 post ended on this line: every little thing you don't have to double check is a win. That is the argument for all of this, and I'd say it more strongly now.

A review is a limited amount of attention. Spend it on whether the change does the right thing, whether the names tell the truth, what happens on the empty state and the error path. Commas, quote styles, import order and unused variables are all things a machine can check and fix without getting tired, so ask it to.

My rule of thumb: if I've left the same review comment three times, it should have been a lint rule. If it can't be a lint rule, it's a conversation, and the team should have it once rather than on every pull request.

There's a bigger point, and it's the same one from 2017 with newer tools. Agreeing the rules is the hard bit. After that, the formatter and the linter hold the line, and people get to review the code.
