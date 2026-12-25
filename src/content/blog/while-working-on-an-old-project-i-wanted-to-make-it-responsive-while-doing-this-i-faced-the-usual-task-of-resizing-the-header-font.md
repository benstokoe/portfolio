---
title: "Using rems for responsive text"
publishDate: "2014-02-19"
image: "../../assets/blog/while-working-on-an-old-project-i-wanted-to-make-it-responsive-while-doing-this-i-faced-the-usual-task-of-resizing-the-header-font-cover.png"
imageAlt: "Cover schematic of one rem type scale across 390, 960 and 1440 pixel viewports"
tags:
  - "CSS"
---

While working on an old project I wanted to make it responsive. While doing this I faced the usual task of resizing the header font.

However, I didn’t want to have loads of media queries to set the size at specific breakpoints.

Therefore I decided to do some research and stumbled across REMs (Responsive Ems). I found [this blog post](https://webdesignerdepot.com/2012/10/a-simple-guide-to-responsive-typography/) and it gave a quick intro into the world of Ems from being used to pixel land.

To use responsive Em’s, basically set the initial html font size as 100%, then at specific break points change the body font size via the body tag in rems, not px. This way you only have to declare one size and all your text will adhere to it.

```js
html { 
  font-size: 100%;
}

body {
  @media (max-width: 640px) { font-size: 1.2rem; } 
  @media (min-width: 640px) { font-size: 1rem; }
  @media (min-width: 960px) { font-size: 1.2rem; }
  @media (min-width: 1100px) { font-size: 1.5rem; }
}
```
