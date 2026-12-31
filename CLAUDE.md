# justinerodriguez.com

Personal site for Justine Rodriguez, copywriter. Built as an interactive 3D scene: a
doll in her box and a dream house that opens into rooms of her portfolio. Concept,
known facts and open questions are in `PRD.md`. Read it first.

Justine owns the content and the approvals unless `PRD.md` says otherwise.

This repository is public. Never commit her phone number, a second email address,
or anything else personal, in code, tests or documents.

## Process

- Work in phases. Stop for approval at the end of each one. Do not start the next
  phase unasked.
- Commit locally after each approved phase. Never push, deploy, buy anything or touch
  DNS without asking first. The live WordPress site stays untouched until told.
- Show changes on localhost first.
- Before saying something is done, run the Playwright check and look at the
  screenshots yourself.
- Say plainly what could not be verified (for example frame rate on real hardware).

## Phases

0. `PRD.md` and this file.
1. Plain static page with all the real content, from one data file. It is the
   fallback for reduced motion, no WebGL and search engines. It must work with
   JavaScript off.
2. One still image of the scene, modelled by Python scripts driving Blender. Three
   rough compositions, each with its three biggest flaws listed, then refine the one
   chosen. Go/no-go gate for the 3D.
3. One working object in the browser: lighting baked into textures, exported as GLB,
   drawn with Three.js. Show the still first and fade to the live scene once loaded.
4. The remaining objects one at a time, then sound (off by default), keyboard access
   and phones.

## Content rules

- Never invent employers, dates, numbers, quotes, awards, clients or projects.
  Anything missing gets a visible `TODO` on the page.
- All content lives in one data file. The plain page and the 3D scene both read it.
  Words on 3D objects are drawn from it, never typed a second time.
- Fine to publish: her email and current employer, once she supplies them.
- Never publish: her phone number, home address, or anything personal she has not
  put in the data file herself.
- Label student, proactive and spec work as such. Never imply a brand was a client
  unless she confirms it.
- No real company logos until she approves each one. This includes logos inside her
  own artwork (Duolingo, Instagram, Cannes Lions, gob.do, game screenshots) and the
  real shapes of the Clio and Cannes Lions trophies.
- No photo showing another person until she approves that photo.
- Collaborators' names appear only as she approves them.
- Look at every image or clip of hers before it is published.

## Originality

- Barbie and Polly Pocket describe the feeling only. No Mattel names, logos,
  lettering, box designs or doll likenesses anywhere a visitor can see, including
  titles, alt text and file names that ship.
- felixrieseberg.com is a quality bar only. Do not copy its scene, objects, code or
  assets.
- The sibling project `../michaelvpatterson.com` followed the same brief. Its
  structure (object modules, bake script writing positions, the check script) may be
  used as a pattern. Its booth, models and content are not reused.

## The finished scene

- Fills the window. On top of the picture only: a way in, a back button, sound,
  "text version", and a short caption for the picked item.
- The visitor arrives at a distance, walks up, looks around; the camera flies to
  whatever they pick. Words for each thing are on the thing where possible.
- Detailed models, not boxes. Real design files of hers are used at true scale.
- Small signs of life: light beams, dust, things that move when touched, screens
  that play.
- Escape, the back button and scrolling each step back one level. It must always be
  possible to get back in.
- Store nothing between visits: no cookies, no local storage, no saved "plain mode".
  No third-party embeds; clips are self-hosted or the object links out.
- Phones get the 3D scene. Upright phones: closer framing, a few fixed views moved
  between by swipe or arrow buttons, no free dragging. A tap near an object picks
  it. A stray tap never throws the visitor out.
- Every clickable object also has a real button for keyboard and screen readers.
- Respect `prefers-reduced-motion`: those visitors get the plain page.

## Tech rules

- Vite, TypeScript and plain Three.js. Justify any other dependency before adding
  it. Add-ons that ship inside the `three` package are not new dependencies.
- Budgets: plain page under 200 KB. Scene under 8 MB before it is interactive.
  60 fps on a normal laptop. Video and other heavy media load only after the scene
  is up.
- Each object is its own module with `mount`, `frame`, `input` and `stop` hooks.
- Positions come from a file the Blender script writes. Never type a position by
  hand in two places.
- The Playwright check covers desktop, tablet and phone sizes, by mouse, keyboard
  and touch, and exits non-zero on any failure.

## Assets

- Use only assets Justine owns, CC0 assets, or ones made for this project. Log each
  in `CREDITS.md` with source and licence before it ships.
- `media/` and `Justine-Corpus/` are raw source material and are never committed. Copy an approved, resized
  file into the site's own assets folder when it is cleared.

## Language and look

- English at `/`, Spanish at `/es/`. Every visible string has both. Labels live in
  `src/render.ts`, content in `src/content.ts`.
- Palette: near-black `#15151b`, cream `#f4f1ed`, magenta `#d027b6`, lime
  `#99ce27`, white. Type: Montserrat (self-hosted). Sweet, but not Barbie pink.

## Commands

- `npm run dev` (port 4320), `npm run build`, `npm run preview` (port 4321). Port
  4173 belongs to the sibling site; do not use or stop it.
- `. ./.pwenv && npm run check`: the Playwright check against the preview server.
  Both languages, three sizes, JavaScript on and off, mouse, keyboard and touch,
  page weight, no stored data, no phone number, no third-party requests. Exits
  non-zero on any failure. Screenshots go to `.shots/`; look at them.

- `blender/house.py`: builds the doll box and the house from code. `-- wide box house`
  renders stills into `blender/out/`.
- `blender/bake.py`: bakes the light into two textures, writes `public/scene/house.glb`
  and `src/scene/anchors.json`. About 20 seconds with `-- --quick`, two minutes without.
  Run both as `blender.exe -b --factory-startup -P "$(wslpath -w blender/bake.py)"`.
- After a bake: `npm run build`, then `node scripts/poster.mjs` (screenshots the live
  scene from the aisle into `public/scene/poster.jpg`), then `npm run build` again.
- `node scripts/look.mjs [base] [desktop|phone] [item ids]`: screenshots of the live
  scene for looking at.

## How the scene is put together

- `src/boot.ts` decides who gets the scene (WebGL 2, no reduced motion, no `?plain`)
  and builds the few buttons that sit on top of it. The plain page stays underneath.
- `src/scene/main.ts` runs the camera, picking, markers and caption. Three levels:
  0 the aisle, 1 walked up, 2 looking at one thing. Back, Escape and scrolling each
  step back one level.
- Each object is a module in `src/scene/objects/` with `mount`, `frame`, `input`, `stop`.
- Every camera view is a shot in `anchors.json`: look at a point from a direction, far
  enough to fit a width and height. This is what makes phones work: the same shots
  frame themselves for any window shape.
- `src/scene/items.ts` turns the data file into the caption for each pickable thing.

## Environment

- This machine is WSL on Windows. Blender is installed on the Windows side and was
  run from WSL in the sibling project as
  `blender.exe -b --factory-startup -P "$(wslpath -w script.py)"`. Check it still
  works before relying on it. Ask before installing anything.

## Branch `through-the-eye` (not yet approved)

This branch replaces the doll house with a new idea; the sections above still
describe the old one and get rewritten only if this is approved.

- `src/scene/main.ts`: her eye mark as a 3D model in a black room, one button, a rush
  through the pupil, then a ring of eight stops lit only where the visitor looks.
  It reads every word and picture from the rendered page, so nothing is typed twice.
- `src/boot.ts` loads the scene, or `src/site.ts` (the text version) for reduced
  motion, no WebGL, or `?plain`.
- `node scripts/look.mjs [desktop|tablet|phone]`: screenshots of the eye and each stop.
