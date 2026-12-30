# justinerodriguez.com: PRD

Status: live at justinerodriguez.com since 2026-12-30. The 3D scene is in (see
"Where the build stands"). Phase 1 built, 2026-12-29. Justine's answers are in "Decisions" below; the
question list further down is kept for the ones still open.
Written so someone who was not in the conversation can build from it.

## Problem

Justine Rodriguez is a copywriter who started as an art director. Her current site
(WordPress + Elementor, live at justinerodriguez.com) lists three projects and two
awards on ordinary pages. It is accurate but forgettable. She wants a site that a
visitor understands in 10 seconds and still remembers the next day.

## Success criteria

1. Within 10 seconds, without clicking, a visitor can say: her name, that she is a
   copywriter, and that she has won awards (Clio Health, Young Lions).
2. The visitor can reach every project and every award in the 3D scene, and the same
   content on the plain page.
3. It feels like a toy you open and play with, not a web page with a 3D picture in it.
4. Works by mouse, keyboard, touch and screen reader; phones get the 3D scene.
5. Budgets hold: plain page under 200 KB, scene under 8 MB before it is interactive,
   60 fps on a normal laptop.

Quality bar: felixrieseberg.com (and his "how to be more ambitious" post). The bar
only. Nothing of its scene, objects, code or assets is copied.

## Concept

A doll in her box, and a dream house that opens.

1. **Arrival.** From a distance the visitor sees a boxed fashion doll: Justine behind
   the clear window of a toy box. The box does the 10-second job the way real toy
   packaging does: her name as the product name, "Copywriter" as the line, and
   call-outs ("Includes: ...") listing awards and projects. Every word on the box
   comes from the data file.
2. **Opening.** The visitor walks up and picks the box or the house. The house swings
   open on its hinge like a pocket-sized clamshell playset, showing rooms.
3. **Rooms.** Each room is one area of the portfolio. Draft mapping, to be confirmed:

   | Room | Holds | Signature object (draft) |
   |---|---|---|
   | Trophy room | Clio Health, Young Lions, FIAP, "Best Project of the Class" | Medals and trophies on a shelf, each with an engraved plate |
   | Art of Waiting | The Puntos GOB campaign | A street ad display (the one in her key art) and a row of waiting-room chairs |
   | Love Language Lessons | The Down syndrome sex-ed campaign | A toy phone showing the two-player flashcards |
   | Factory of Emotions | The 2D animation | A small factory machine with a screen that plays the film |
   | Writing desk | About her | Journal, pencil, doodles ("I journal, write direct to paper, and doodle") |
   | Front door / mailbox | Contact and socials | Mailbox with LinkedIn, Instagram, email |

4. **Picking.** The camera flies to whatever is picked. The words for it are on the
   object (box panel, plate, screen, journal page) where possible, plus a one-line
   caption.

Her own mark, the magenta sun-with-an-eye from her current site, is the emblem on the
box and the house. The palette starts from that magenta.

### Pushback on the concept

- **Barbie and Polly Pocket are Mattel trademarks.** They are fine as a description
  of the feeling. The site itself must be an original toy: no Barbie or Polly Pocket
  names, logos, lettering style, box design or doll likeness anywhere a visitor can
  see, including page titles and alt text. "Fashion doll in a box" and "clamshell
  dream house" are a genre, and the genre is free to use.
- **Pink dollhouse vs "Honest Work."** Her current line is dry and direct. A sugary
  scene could fight it, or the contrast could be the joke (deadpan copy on toy
  packaging). This needs her call; see question 5.
- **Only three projects today.** Six rooms with three projects may look thin. Either
  she adds projects, or the house is smaller (four rooms) and denser.
- **The doll is her likeness.** A stylised figure avoids the uncanny look of a photo
  on a 3D body. See question 6.
- **Trophy shapes are protected designs.** The Clio statuette and the Cannes lion are
  trademarks. Until she approves otherwise, awards are generic medals with engraved
  text.

## What we already have (from her live site, read 2026-12-29)

Text is quoted as published. Nothing below is invented; gaps are marked TODO.

- **Name:** Justine Rodriguez (credits also spell it Rodríguez).
- **Home line:** "I'm here to show you Honest Work."
- **About:** "Copywriting is my jam. I started my career as an art director and in
  the meantime, fell in love with words. I'm the girl that journals, likes to write
  direct to paper, and also doodles things people actually understand."
- **Awards listed on About:** Clio Health Awards; Young Lions.
- **Links:** linkedin.com/in/justine-rodriguez, instagram.com/justinerodb.
- **Email:** TODO. **Current employer:** TODO. **Job history:** TODO.

Projects:

| Project | Category | Her role | Awards as published | Media |
|---|---|---|---|---|
| Art of Waiting ("El Arte de la Espera") | Advertising | Copywriter | "Young Lions Digital, Cannes Dominicana 2024". The key art carries a "Young Lions Digital GOLD" badge; the text does not say gold | 8 images, 1 GIF, Vimeo 1188503531. Description is in Spanish |
| Love Language Lessons | Advertising | Copywriter and designer | "x1 Silver Clio Health Awards Digital/Mobile (Student)", "x1 Bronze FIAP Awards" | 8 images, 4 GIFs, YouTube AZT47spB1gc |
| Factory of Emotions | 2D animation | Creative director | "Best Project Of The Class" | 1 image. No video on the page |

Published credits name other people: Julio Rodríguez (motion); Jimmy Jimenez
(copywriter and designer); Javiel Matos, Franklin Valdez, Pedro Luis Arias (motion
graphics); Leonardo Ariel (art director).

Raw copies of the 34 images in her WordPress library are in `media/from-wordpress/`
(not committed). `CREDITS.md` lists them with what is known. Several are not used on
any live page and their origin is unknown.

## Scope

- Phase 0: this PRD and `CLAUDE.md`.
- Phase 1: plain static page, all real content from one data file, works with
  JavaScript off. It is the fallback for reduced motion, no WebGL and search engines.
- Phase 2: one still image of the scene from Blender, driven by Python. Three rough
  compositions, three biggest flaws each, refine the chosen one. Go/no-go for the 3D.
- Phase 3: one working object in the browser: baked lighting, GLB, Three.js. Still
  first, fade to live.
- Phase 4: remaining objects one at a time, then sound (off by default), keyboard
  access, phones.

(The brief numbered the phases 1, 2, 1, 1, 1. They are renumbered 0 to 4 here.)

## Non-goals

- No CMS, blog, contact form, analytics, cookies or stored preferences.
- No third-party embeds in the scene (YouTube and Vimeo players set cookies). Clips
  are self-hosted from her files, or the object links out.
- No replacement of the live WordPress site, no DNS change and no deploy until she
  asks. Keep a backup of the WordPress site before anything is switched.
- Nothing of Mattel's. Nothing of felixrieseberg.com's.

## Where the build stands (2026-12-30)

- Hosting: GitHub Pages from `main`, DNS and email forwarding at Namecheap. The old
  WordPress site is no longer reachable at the domain. Justine asked for updates to be
  pushed and published as the work goes.
- Composition: she first asked for something closer to a pocket compact, saw three
  roughs of that, and chose the earlier "shelf at night" view: the doll box on the
  left, the open house on the right.
- Done: the baked scene in the browser with all seven things pickable (the box, three
  projects, trophy room, writing desk, mailbox), the house swinging open on the way in,
  dust, the box rocking when touched, her project pictures on the three little screens,
  keyboard access, upright-phone views, English and Spanish.
- Second pass after her first look ("bigger house on arrival, better graphics, works
  on the phone"): the arrival view is closer and the house stands mostly open; the doll
  was rebuilt with proper arms, face and curls; rooms gained wallpaper, lamps, a clock,
  a rope queue, gears, books and flowers; the toys now stand on a wooden shelf against
  a wall; a phone held sideways gets its own layout.
- Not done yet: sound; her videos on the screens (the files are in `Justine-Corpus/`);
  words on the objects beyond
  the box lettering; the counts on the box read from the data file (they are typed in
  `blender/house.py` today, marked with a `ponytail:` note).
- Not verified: frame rate on real hardware (the check runs on software rendering),
  real phones and tablets, screen readers.

## Decisions (Justine, 2026-12-29)

- Domain is justinerodriguez.com, with a g.
- Facts come from her LinkedIn export, her résumé and her current site. Raw copies
  are in `Justine-Corpus/` and `media/` (neither is committed).
- English by default, Spanish as an option. Built as two static pages, `/` and
  `/es/`, so the switch works with JavaScript off. Spanish text that did not exist
  already was translated for this site and needs her read-through.
- The award is written "Cannes Lions Dominicana, Young Lions Digital", as on her
  résumé.
- Start with the three projects on her current site. Her folder holds more for
  later: Moverse es la Meta (Claro half marathon), Corónate con Spartan (Young
  Lions Digital 2025), R3000, Mercadexpo "Five Senses", her thesis (Dulces
  Criollos), and agency decks for Ogilvy and JOAN.
- Project labels follow her own documents: Art of Waiting is a Young Lions
  competition entry; Love Language Lessons is a student concept campaign for
  Duolingo; Factory of Emotions is a class project.
- Look: straight and sweet, but not Barbie pink. Palette from her site and résumé:
  near-black `#15151b`, cream `#f4f1ed`, her magenta `#d027b6`, lime `#99ce27`,
  white. Type: Montserrat, heavy, as on her site.
- The doll: a stylised figure made for the site, taken from her portrait (dark
  curly hair with a centre part, black top). Her accessories in the box are the
  true things about her: journal, pencil, medals.
- She asked for fewer stops. Phases still end with something to look at on
  localhost, but questions are batched and defaults are taken where the rules allow.

### Still open

- Which email to show. The site uses the one on her résumé. Her LinkedIn lists a
  different one.
- Sources disagree; the page leaves these out until she says which is right:
  paternity leave "2 to 15 days" (LinkedIn) vs "7 to 15 days" (résumé); UNIBE
  2019 to 2023 vs 2019 to 2021; Miami Ad School 2022 to 2023 vs 2023; "Grupo
  Tarrazo" (LinkedIn) vs "Brandbox SRL" (résumé) for 2021; Clio Health category
  "Digital/Mobile" (site) vs "Digital Innovation" (résumé).
- FIAP Bronze: year and category. "Best Project of the Class": school and year.
- One yes or no on what is shown: her project artwork contains other companies'
  logos (Cannes Lions, Duolingo, Instagram, gob.do), and credits name her
  collaborators. All of it is on her current site already.
- Whether "MORET / Just Wonder Now" in the brand identity folder is her own brand
  or a client's.
- Location is left off the page. Phone number is never shown.

## Open questions for Justine (original list)

Identity and facts
1. The brief says justinerodri**q**uez.com, which does not resolve. The live site is
   justinerodri**g**uez.com. Confirm the g spelling.
2. One line for the box: is it "Copywriter", or something longer? Where are you
   based, and may the site say so?
3. Email to show, and current employer (both allowed by the brief). Job history:
   which employers, titles and years? A résumé or LinkedIn export is the easiest way.
4. Site language: English, Spanish, or both? Art of Waiting is in Spanish today.

Concept
5. Tone: play the dollhouse straight (pink, sweet), or deadpan "Honest Work." copy on
   toy packaging? Does "Honest Work." stay as the line?
6. The doll: a stylised figure made for the site, or your photo on a card insert in
   the box? Send reference photos you are happy with (the black-background portrait
   is the only one we have). Any signature outfit, hair or prop?
7. Room list above: right rooms, right objects? What object would you pick for each
   project?

Awards
8. "John Lyons medals" in the brief: is that Young Lions? Exact wording, year, medal
   and category for every award: Young Lions (is it Gold?), Clio Health (Silver,
   student, which year?), FIAP (Bronze, which year and category?), "Best Project of
   the Class" (which school and year?). Any others?
9. Do you have photos of the physical trophies or certificates? May the scene show
   the real Clio and Cannes Lions shapes and logos, or generic medals with text?

Projects
10. Are the three projects the full list, or are there more? The media library also
    holds a "Rep Dom" T-shirt photo, a "Cereo City" jacket, a modern house, COOPESA
    staff photos and two website mock-ups. Which are your work, and for whom?
11. For each project: client or school, year, whether it ran or was a student or
    proactive idea, and the result if any. Love Language Lessons uses Duolingo's
    brand and character and Art of Waiting uses gob.do: was either made with the
    brand? This decides how each is labelled.
12. Original files: the two videos (and Factory of Emotions, which has none on the
    site), layered artwork, fonts, your logo as vector, your doodles and journal
    pages. Sound: any music you own?

Approvals
13. Logos that appear in your artwork (Duolingo, Instagram, Cannes Lions, gob.do,
    game screenshots): approve each, or should they be cropped out?
14. Collaborators' names in credits: keep publishing them as on the current site?
15. Photos showing other people (the Rep Dom photo, COOPESA staff, the crowd in the
    Art of Waiting key art): approve each or leave out.
16. Who signs off each phase?

Hosting
17. Where is the domain registered and where is WordPress hosted? Should the new
    site replace WordPress or sit beside it until it is ready?

## Could not verify

- Any award, date, role or client beyond what her own site says.
- Who owns the rights to each image in her media library.
- Only 11 of the 34 library images have been looked at so far (see `CREDITS.md`).
