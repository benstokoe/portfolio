---
title: "Trailing comma, or no trailing comma"
publishDate: "2017-10-06"
image: "../../assets/blog/trailing-comma-or-no-trailing-comma-cover.png"
imageAlt: "Cover diff comparison showing a trailing comma reduces adding an object key to one changed line"
tags:
  - "Javascript"
  - "Git"
  - "Code Review"
metaTitle: "Trailing comma, or not trailing comma"
---

Linting is an essential part of development. It helps you keep a consistent level of quality and rules to stick to.

However there’s one rule that until recently I turned off. [Comma-dangle](https://eslint.org/docs/rules/comma-dangle).

Comma-dangle  states whether the last item in a object should have a  trailing comma.  I used to think this was pretty useless and liked how it  was without  the comma. But a work mate recently brought up a good  point.

Git diffs…

Say you have an object without a trailing comma on the last item…

```js
const object = {
  first: "hello",                             
  last: "goodbye"                             
};                         
```

If I then go and add a new item to the end of that object, my git diff will look like so:

```js
const object = {
  first: "hello",
  last: "goodbye"
  last: "goodbye",
  final: "the end" 
};
```

Notice how it says that *last* has changed? Because we’ve added a comma on the end… a bit annoying. If we used trailing commas:

```js
const object = {
  first: "hello",
  last: "goodbye",
  final: "the end",
};
```

Git Diff will now not complain about last as we haven’t needed to update that line, we just added final onto the end.

This  seems like a small win, but when you have to review tens/hundreds of  lines of code, every little thing you don’t have to double check is  definitely a win!
