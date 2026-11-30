# KUDO Academy: trainee interface design guidelines

The trainee side of the KUDO Academy is warm, user-friendly and low in cognitive load. A trainee should always know
what to do next, and never feel judged by the screen. KUDOG, the virtual coach, is the support lever: he explains,
encourages and answers. These rules keep every page consistent. The styles live in `public/warm.css`, scoped to
`body.warm`.

## Principles

1. **One page, one job.** Home is this week. My Courses is the whole program. My Results is the tests you take.
   My Progress is how far you have come. Anything else is folded, linked or left out.
2. **No legends.** A visual must explain itself. Details come on hover, focus or tap (`data-tip`), and KUDOG says
   the rest in one line.
3. **Handwriting is KUDOG speaking, never a number to compare.** The Caveat hand (`--hand`) is reserved for KUDOG's
   lines, statuses in his voice ("You are here", "Done") and "You!". Scores, percentages, counts and gains are set
   in Nunito, never in the hand.
4. **Kind about performance.** Amber and warm orange say "not yet"; a loss shows as a soft rose segment on a track,
   never as red text or a red badge. Nothing to recap means no card, not an empty one.
5. **The KUDO brand is always written "KUDO"**, in capitals.

## Card titles

A title says what the card holds, in a few words, in sentence case. It never repeats the page title.

- **The trainee's own named things take "My"**, like the menu: My Readiness, My Learning program, My focus areas,
  My Starting Point, My modules since my initial assessment.
- **Cards tied to a week say which one**: This week's courses, Last week's recap, This week's challenge,
  This week's standing.
- **Reference cards on a course page describe their content**: What you'll be able to do, Resources to go deeper,
  When to hand over to Technical Support, How was this course?
- **Steps use the tracker's names**: Step 1: Learn, Step 2: Practise, Step 3: Decide, Step 4: Explain it, Prove it.
- **Views of a list say how it is cut**: Results course by course, Day by day, Checkpoint by checkpoint,
  Earlier releases.
- To trainees, a module is a "course": "How was this course?", not "this module".

## Colours

| Token | Value | Use |
| --- | --- | --- |
| `--coat` | #E8913F | The one accent: primary buttons, progress fills, the open step |
| `--coat-hi` | #D97E2B | Primary button hover |
| `--coat-tint` | #FDF0E2 | Highlighted rows and cards, KUDOG's status bar, hover backgrounds |
| `--coat-ink` | #8A4A12 | Links, small labels above figures, KUDOG's handwriting |
| `--leaf-ink` / `--leaf-tint` | #4A7314 / #EEF6DC | Done, target reached, a gain |
| `--rose-ink` / `--rose-tint` | #A3463B / #FCEBE8 | Rare: a test to retake. Never for a score on its own |
| `--ink` | #2E2A27 | Titles and body text |
| `--ink-3` | #6E655D | Secondary text and small labels (4.5:1 or better on the cream ground) |
| `--ground` / `--paper` | #FBF8F4 / #FFFFFF | Page background / cards |

Do not use navy, black or blue buttons on trainee pages. `--sky` stays for the admin side and a few neutral chips.

## Buttons and links

- **Primary** (`.btn.primary`, `.btn.continue`): orange `--coat` with dark text. One per card at most; the main
  action of the page ("Continue the course", "Take the course", "Next").
- **Secondary** (`.btn`): white with a light outline. Everything else.
- **Quiet actions** ("Start" on a quick review, "See My Progress", "Your whole program"): a link in `--coat-ink`,
  underlined, no box.
- Labels say what happens: "Take the course", not "Go". On phones a long label may shorten ("Continue"), with the
  full label kept for screen readers.
- Every button and link has a visible focus ring and a 44px tap target on phones.

## Chips and tags

- Chips name a state, not a score: Done, Up next, Optional, On pace.
- One accent per group of tags: resource kinds on a course page are all `chip res-k` (coat tint, coat ink).
- No "x of y" chips where the visual already shows the count.

## Figures

- One big figure per card at most (Nunito 900, `#8A4A12`), with a plain label above it in `--coat-ink`.
- Gains in `--leaf-ink` with a sign ("+12 points"). A loss is a soft rose segment on the track, not red text.
- Tracks (`mtrack`): open circle = where you started, dot = where you are, orange flag = target. The dot's colour
  carries the band. No legend; tips on the points.

## KUDOG

- KUDOG speaks through `kudogNote(text)`: his face and one handwritten line, short, warm, specific to the page.
- One emotion per scene in his films, and he waits to be free before the next bubble.
- His suggestions in the chat panel follow the page you are on.

## Motion

- Hover and open/close in 120 to 240ms with `--hv-ease`; cards lift by 2px with `--hv-shadow`.
- Everything respects `prefers-reduced-motion`: no lift, no bounce.

## Layout

- Mobile first: at 390px nothing is cut, the status bar is one line, and pages end above the Ask KUDOG button.
- Locked or old content is folded: locked cards behind one "+N more cards to earn" tile, older releases as one-line
  rows, the starting point at the bottom of My Results.

## Before shipping a change

Check what depends on it: the guided tour (`public/tour.js`), KUDOG's knowledge (`server/coach.js`), collectibles,
lessons and the admin preview. Look at the page at 1280px and at 390px.
