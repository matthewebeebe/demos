# Prototypes

Clickable design prototypes by Matthew Beebe, each a single self-contained page.

- `webos-calendar/` — webOS calendar prototype
- `cohart/` — Cohart art marketplace: `index.html` is the full demo on the desktop shell (self-running tour with captions, clickable once the visitor takes over); `tour.html` is the caption-free tour shown for `?mode=preview`

## Desktop demo template (Compa, Numenor, Cohart)

Desktop web-app demos share two files in `shared/`:

- `dc-runtime.js` runs a design prototype's markup (`sc-if`, `sc-for`, `{{ }}`) and its `Component` class outside the design canvas.
- `demo-shell.js` + `demo-shell.css` put the app in a browser window that scales to fit, with a caption and replay/stop/full-screen buttons (under the window, or beside it at the bottom right when the space is wide), an animated cursor and a self-running tour that stops when the visitor clicks. It reads `?bg=none|rrggbb` and `?ink=dark`, and reports its height to a host page that listens for `hx-height`.

A new demo is a folder with `index.html` (the prototype's styles, its markup in `<template id="tpl">`, its `Component` class, then the shared scripts) and `tour.js` (mount the prototype, then `DemoShell.start({...})`). See `compa/` for a working example.

## Preview mode and the overlay

Any demo can run as a quiet preview: add `mode=preview` to its address. The preview has no caption or controls, just an "Open the demo" pill. It pauses while it's scrolled out of view, stays still for visitors who ask for reduced motion, and can't take the keyboard focus. Clicking it opens the full demo.

`shared/hx-host.js` runs on the host site (one line in the footer Code Injection). It sizes `iframe.hx` embeds to the height they report, opens previews in an overlay (× button, Esc or a click outside closes it), and opens any element with `data-hx-open="https://…"` in the same overlay. Without it, previews open in a new tab.

A new demo joins in by loading `shared/hx-preview.js` first in its `<head>`, hiding its own caption and controls under `html.hx-preview`, and handing its tour to `HXPreview.hook({start, stop, playing})`. Demos built on the desktop shell get all of this already.
