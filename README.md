# Amber Qi — portfolio

Live: https://qkid1412.github.io/myportfolio/

A single-page portfolio with four switchable skins — **Arcade** (default), **Radar**, **Editorial** and **Terminal** — each in light and dark mode. Plain HTML, CSS and JavaScript: no framework, no build step. GitHub Pages serves the `master` branch as-is.

| File | What it holds |
|---|---|
| `index.html` | All content. Skin-specific wording uses `.s-a` / `.s-r` / `.s-e` / `.s-t` spans. |
| `css/style.css` | Design tokens per skin and mode, layout, skin overrides. |
| `js/app.js` | Skin/mode switching, scroll effects, radar scope, terminal, achievements, Flappy Rocket. |
| `img/archive/` | Thumbnails for the 2016–2018 projects. |

Preview locally with any static server, e.g. `npx serve .`, or link a skin directly with `?skin=radar`.

Easter eggs: the terminal skin is a working shell (`help`), and the Konami code launches a game.
