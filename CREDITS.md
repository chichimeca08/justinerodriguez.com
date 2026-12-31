# Credits

Every asset used on the site is logged here with its source and licence.

## Shipped

| Asset | Used for | Source | Licence |
|---|---|---|---|
| `public/img/art-of-waiting.webp`, `love-language-lessons.webp`, `factory-of-emotions.webp` | Project pictures on the plain page | Justine's current site (library IDs 189, 160, 136), the 768 px sizes | Her work. 189 carries the Cannes Young Lions badge; 160 shows Duolingo's name and the Instagram logo. Waiting for her yes |
| `public/img/justine.webp` | Portrait in About | Her current site (ID 63), 240 px size | Her own photo |
| `public/img/mark.webp` | Header, footer, tab icon | Her current site (ID 120) | Her own mark |
| `public/fonts/montserrat-latin.woff2` | All text | Montserrat variable, Latin subset, from Google Fonts | SIL Open Font License 1.1 |

| `public/scene/house.glb`, `public/scene/poster.jpg` | The 3D scene and its opening still | Modelled and baked by `blender/house.py` and `blender/bake.py`. Every model is built by that script; nothing is downloaded. The still is a screenshot of the live scene | Made for this project |
| Lettering inside the scene | Her name and role on the doll box | Montserrat Black, read from the Windows font folder at bake time and exported as shapes | SIL Open Font License 1.1 |
| Three.js | Draws the scene | npm package `three` | MIT |

No third-party requests are made by the page: the font is self-hosted.

## Raw material, not cleared

Copied on 2026-12-29 from the media library of Justine's live WordPress site into
`media/from-wordpress/` (not committed). File names start with the library ID.
"Seen" means someone has looked at the image. Nothing here may ship until Justine
confirms she owns it and approves any logos and people in it.

| IDs | What | Used on live site | Seen | Flags |
|---|---|---|---|---|
| 63 | Portrait of Justine, black background | About | Yes | Her own likeness |
| 120, 122 | Her mark: magenta sun with an eye (two versions) | Header | 120 yes | Need vector original |
| 189 | Art of Waiting key art | Work list, project page | Yes | Cannes Young Lions logo; illustrated crowd |
| 180 to 187 | Art of Waiting boards (7 images, 1 GIF) | Project page | 181 yes | 181 shows the gob.do logo, game screenshots, a stranger's name in a screenshot, a metro crowd photo |
| 156 to 162 | Love Language Lessons boards (7 images) | Project page | 160, 162 yes | Duolingo name and character style, Instagram logo |
| 163 to 166 | Love Language Lessons GIFs (0.9 to 3.9 MB each) | Project page | No | Too heavy to ship as GIF |
| 118, 136 | Factory of Emotions character (same image twice) | Work list, project page | 136 yes | None seen |
| 153 | Man in a "Rep Dom" T-shirt and cap, brick wall | None found | Yes | Shows another person. Origin unknown |
| 106, 107 | "Cereo City" printed jacket, close-ups | None found | 107 yes | Origin unknown |
| 109, 116 | Modern house at dusk (same image twice) | None found | 116 yes | Number plates, a person in the doorway. Origin unknown |
| 99 to 102, 134 | COOPESA staff and office photos | None found (attached to Factory of Emotions in the library) | 134 yes | Shows people and a company logo. Origin unknown |
| 104, 105 | Website mock-ups (construction firm, "We are sporter") | None found | No | Origin unknown |

Videos referenced by the live site, not downloaded: Vimeo 1188503531 (Art of
Waiting), YouTube AZT47spB1gc (Love Language Lessons). Original files needed.

## Justine-Corpus (her Drive folder, downloaded 2026-12-30, not committed)

45 files, 1.1 GB: original videos for Love Language Lessons, Factory of Emotions,
Moverse es la Meta, Corónate con Spartan and R3000; storyboard frames; campaign
boards; agency decks; her résumé; a brand identity (`.ai` and PDFs). Only the
résumé has been read so far. Nothing from it ships yet.

## Branch `honest-work` (local preview, not published)

| Asset | Source | Licence / status |
| --- | --- | --- |
| `public/fonts/archivo-expanded-black.woff2` | Archivo (Omnibus-Type), Black at 125% width, Latin subset, from Google Fonts | SIL Open Font License 1.1 |
| `public/fonts/dm-sans.woff2` | DM Sans (Colophon Foundry), 400–700, Latin subset, from Google Fonts. The text face of her résumé | SIL Open Font License 1.1 |
| The eye mark (drawn in `src/render.ts`) | Redrawn as a vector from her own mark (`media/from-wordpress/120-Ojo-j.webp`) | Hers |
| `public/img/work/moverse-*.webp` | Her case boards, `Justine-Corpus/.../MOVERSE ES LA META` | Hers. **Not cleared:** Claro and sponsor logos, photos of runners |
| `public/img/work/lll-*.webp` | Her case boards, `Justine-Corpus/.../LOVE LANGUAGE LESSONS DUOLINGO` | Hers. **Not cleared:** Duolingo and Instagram marks |
| `public/img/work/waiting-*.webp` | Her case images from her old site, `media/from-wordpress` | Hers. **Not cleared:** gob.do logo |
| `public/img/work/factory-*.webp` | Frames and storyboard, `Justine-Corpus/.../FABRICA DE LAS EMOCIONES` | Hers |
| `public/clips/factory.mp4`, `.webp` | 14 silent seconds cut from her film with `blender/clip.py` | Hers |
| `public/clips/moverse.mp4`, `.webp` | 14 silent seconds cut from the campaign film | **Not cleared:** shows runners' faces and Claro branding |

## Branch `through-the-eye`

| Asset | Source | Licence |
| --- | --- | --- |
| 3D eye mark (burst, eye, pupil), built in code in `src/scene/main.ts` | Made for this project, after Justine's own mark | Hers |
| Room, floor, dust and light | Made for this project, in code | Project |

The room shows the same pictures and clips as branch `honest-work`. The ones marked
not cleared there are not cleared here either.

### Added 31 Dec 2026, published at the site owner's instruction

| Asset | Source | Licence | Note |
| --- | --- | --- | --- |
| `spartan-1..4.webp`, `clips/spartan.*` | Frames and a 13 s silent cut from her Young Lions Digital 2025 case film | Hers and her partner's | Shows the Spartan brand mark. The opening seconds with social-media clips of private people, and the frames showing other drinks brands, are left out. |
| `five-1..4.webp` | Pages from the Five Senses deck for Mercadexpo 2021 | Hers and her team's | Shows the Mercadexpo and UNIBE marks. Pages with speakers' names and photos are left out. |
| `carretera-1..5.webp` | Pages from her final degree project at UNIBE, 2021 | Hers and her co-author's | Pages with people's photos and student numbers are left out. |
| `r3000-1,2,3,5.webp`, `clips/r3000.*` | Poster, frames and a 14 s silent cut from the short film R-3000 | Hers and her team's | The poster carries the full film credits and the ITLA mark. |
| `clips/factory.*`, `clips/moverse.*` | Re-cut so the frame is no longer cropped | As before | The Claro cut shows runners and the Claro race branding. |
| Clouds, shapes, floor, ceiling burst in the scene | Made for this project, in code | Project | Decoration only. |
| Billboard, street poster case, frame, phone, laptop, television, hoarding, cinema, film strip, clipboard and medals in the scene | Made for this project, in code (`src/scene/artifacts.ts`) | Project | Generic objects; no maker's product is copied. |

Not yet confirmed by Justine herself: every brand mark above and in the earlier
tables, the runners in the Claro film, and the collaborators named on the R-3000
poster. Text credits on the site name only her.
