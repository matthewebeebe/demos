# Prototypes

Clickable design prototypes by Matthew Beebe, each a single self-contained page.

- `webos-calendar/` — webOS calendar prototype

## Desktop demo template (Compa, Cohart)

Desktop web-app demos share two files in `shared/`:

- `dc-runtime.js` runs a design prototype's markup (`sc-if`, `sc-for`, `{{ }}`) and its `Component` class outside the design canvas.
- `demo-shell.js` + `demo-shell.css` put the app in a browser window that scales to fit, with a caption, replay/stop/full-screen buttons, an animated cursor and a self-running tour that stops when the visitor clicks. It reads `?bg=none|rrggbb` and `?ink=dark`, and reports its height to a host page that listens for `hx-height`.

A new demo is a folder with `index.html` (the prototype's styles, its markup in `<template id="tpl">`, its `Component` class, then the shared scripts) and `tour.js` (mount the prototype, then `DemoShell.start({...})`). See `compa/` for a working example.
