# justinerodriguez.com

Personal site for Justine Rodriguez, copywriter. The visitor meets her eye mark as a
3D model on black, presses one button, rushes in through the pupil and becomes the
eye: it opens on a flood of light and colour, and from then on only what it looks at
is lit. Her work, awards and words hang in a ring around it. `PRD.md` holds the
earlier brief (a doll house) and the open content questions; the doll house itself
was dropped.

This repository is public. Never commit her phone number, a second email address,
or anything else personal, in code, tests or documents.

## Process

- Show changes on localhost first, run the check, and look at the screenshots before
  saying something is done.
- `main` is published by GitHub Pages on every push. Do not buy anything or touch DNS
  without asking.
- Say plainly what could not be verified (for example frame rate on real hardware).

## Content rules

- Never invent employers, dates, numbers, quotes, awards, clients or projects.
  Anything missing gets a visible `TODO` on the page.
- All content lives in `src/content.ts`. The page is rendered from it at build time,
  and the scene reads every word and picture from that rendered page, so nothing is
  typed twice.
- Fine to publish: her email and current employer.
- Never publish: her phone number, home address, student numbers, or anything
  personal she has not put in the data file herself.
- Label student, proactive and spec work as such. Never imply a brand was a client
  unless she confirms it.
- Client and brand marks inside her own work, pictures of other people, and
  collaborators' names are listed in `CREDITS.md` with whether she has confirmed them.
  Text credits name only her until she confirms the others.
- Look at every image or clip of hers before it is published. Leave out frames that
  show private people (for example the social-media clips at the start of a case film).
- The clouds and shapes between the stops are decoration. They stand for no project.

## Tech rules

- Vite, TypeScript and plain Three.js. Justify any other dependency before adding
  it. Add-ons that ship inside the `three` package are not new dependencies.
- Budgets: text version under 200 KB before scrolling. Scene under 8 MB before it can
  be entered. 60 fps on a normal laptop. Clips load only when the light finds them.
- Store nothing between visits: no cookies, no local storage. No third-party
  requests; clips are self-hosted.
- Reduced motion, no WebGL, or `?plain` in the address gets the text version, which
  must also work with JavaScript off.
- Every stop is a real button for keyboard and screen readers. Escape steps back one
  level. It must always be possible to get back in.

## Language and look

- English at `/`, Spanish at `/es/`. Every visible string has both. Labels live in
  `src/render.ts`, content in `src/content.ts`.
- Palette: black `#0c0c0f`, cream `#f4f1ed`, magenta `#d027b6`, lime `#99ce27`; each
  case adds the colours of its own work. Type: Archivo Expanded Black and DM Sans,
  self-hosted.

## How it is put together

- `vite.config.ts` renders `index.html` and `es/index.html` from `src/content.ts`
  through `src/render.ts`.
- `src/boot.ts` loads the scene, or `src/site.ts` (motion for the text version).
- `src/scene/main.ts` runs the scene: the eye model, the ring of stops, input.
  Stops are spaced evenly round a ring; add a case to `content.ts` and it gets a stop.
- `src/scene/artifacts.ts` builds the inside of a stop. Her work is advertising, so
  each picture goes on the object it was made for: billboard, street poster case,
  gilt frame, phone, laptop, old television, hoarding poster, cinema, film strip,
  clipboard. Set `on` beside a picture or clip in `content.ts` to choose. The words of
  the case are typed onto clipboard sheets. Awards hang as medals. Nothing opens as a
  web page unless the visitor asks to "read as text".
- `src/scene/kit.ts` holds what both share: the gaze light, materials, drawn words.

## Commands

- `npm run dev` (port 4320), `npm run build`, `npm run preview` (port 4321). Port
  4173 belongs to the sibling site; do not use or stop it.
- `. ./.pwenv && npm run check`: the Playwright check against the preview server.
  Both languages, three sizes, JavaScript on and off, mouse, keyboard and touch,
  weight, no stored data, no phone number, no third-party requests. Exits non-zero
  on any failure. Screenshots go to `.shots/`; look at them.
- `node scripts/look.mjs [desktop|tablet|phone]`: screenshots of the eye and each stop.
- `node scripts/img.mjs <src> <out.webp> <width>`: resize a picture.
- `blender.exe -b --factory-startup -P "$(wslpath -w blender/clip.py)" -- <src> <out.mp4> <start s> <length s> <width>`:
  cut a silent loop from a film (absolute Windows paths).
- `node scripts/poster.mjs <clip.mp4> <out.webp> <second>`: a still from a clip.

## Assets

- Use only assets Justine owns, CC0 assets, or ones made for this project. Log each
  in `CREDITS.md` with source and licence before it ships.
- `media/` and `Justine-Corpus/` are raw source material and are never committed.

## Environment

- WSL on Windows. Blender is installed on the Windows side. Ask before installing
  anything.
