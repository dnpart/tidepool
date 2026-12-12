# Tidepool: notes for Claude

`PLAN.md` is the source of truth for design and behavior. Mockup screenshots are in `design/`.
This file records progress and decisions made during the build so a new session can pick up cleanly.

## Status

| Phase | State |
| --- | --- |
| 1. Foundation (Vite, PWA, theme, settings, deploy) | Done |
| 2. Art (creatures, cards, backs, `#/gallery`) | Done |
| 3. Home, Settings, sky | Done |
| 4. Sound | Done |
| 5. Solitaire rules | Done |
| 6. Solitaire screen | Done |
| 7. Speed | Done |
| 8. Polish pass (PLAN.md checklist) | Done |
| 9. Tide Pairs | Done |
| 10. Blackjack rules | Done (`games/blackjack/rules.ts`, `storage.ts`, tests) |
| 11. Blackjack screen | Done (owner checked it on the phone) |
| 12. Winter palette and snow | Done (owner checked it on the phone) |
| 13. Fox + Owl art | Done (owner approved the three composed characters) |
| 14. Fox + Owl cards and the Deck setting | Done (owner checked it on the phone) |
| 15. The deck runs the games | Done (owner checked it on the phone) |
| 16. Card backs follow the palette | Done (owner checked it on the phone) |
| 17. Honeycomb and Forest palettes and skies | Done (owner checked it on the phone) |
| 18. Bee, sloth, toadstool and luna moth art | Done (owner checked it on the phone) |
| 19. The two new decks and the Deck setting | Done (owner checked it on the phone) |
| 20. The new decks run the games | Done (owner checked it on the phone) |
| 21. Card backs for every palette | Done (owner checked it on the phone) |
| 22. Cat art | Done (owner checked it on the phone) |
| 23. The Cats deck runs everything | Done (owner checked it on the phone) |
| 24. Cat card backs | Done (owner checked it on the phone) |
| 25. Dominoes rules | Done (`games/dominoes/rules.ts`, `storage.ts`, tests) |
| 26. Dominoes screen | Done (owner checked it on the phone) |
| 27. Pond Hop rules | Done (`games/pondhop/rules.ts`, `storage.ts`, tests) |
| 28. Pond Hop screen | Done (owner checked it on the phone) |
| 29. Two phones: connection test (`#/together`) | Done (works between two phones in Chrome; fails in Brave) |
| 30. Fishy rules | Done (`games/fishy/rules.ts`, `storage.ts`, tests) |
| 31. Fishy screen | Built; the owner checked it, testers' feedback pending (calls may be too sharp) |
| 32. Bubble Pals rules | Done (`games/bubblepals/rules.ts`, `ai.ts`, `storage.ts`, tests) |
| 33. Bubble Pals screen, Solo | Done (owner: "It plays really well") |
| 34. Bubble Pals Versus | Built; waiting for the owner to check it on the phone |
| 35. Coral Stack rules | Done (`games/coralstack/rules.ts`, `storage.ts`, tests) |
| 36. Coral Stack screen | Built, then Versus swapped for Levels at the owner's request, then shapes and colors that unlock by level (Nov 7); waiting for the owner to check it |
| 37. Tide Swap rules | Done (`games/tideswap/rules.ts`, `ai.ts`, `storage.ts`, tests) |
| 38. Tide Swap screen | Built, then reworked at the owner's requests (flick down to drop, drag to swap, Next boxes, whole-column swaps, Solo pearl levels); waiting for the owner to check it |
| 39. Fishy for up to four phones, joining by room code | Built Dec 11 on Pond Hop's table, now shared (`together/table.ts`, `useTable.ts`, `TableCards.tsx`; `games/fishy/table.ts`); tested with three Playwright pages against `wrangler dev`; waiting for the owner and friends to try it |
| 40. Go rules | Done (`games/go/rules.ts`, `fastBoard.ts`, `storage.ts`, tests) |
| 41. Go computer | Done (`games/go/ai.ts`, `computerWorker.ts`, `computer.ts`, tests) |
| 42. Go screen | Built Dec 8 with the pond board (look C of `design/go-boards/boards.html`); waiting for the owner to check it on the phone |
| 44. Driftwood palette, paw print sky, Pond Hop's mud puddle (light) and washtub (dark) | Built Dec 4; waiting for the owner to check it on the phone |
| 45. Pug + Terrier art and deck in the Deck setting | Built Dec 4 (`src/art/Dog.tsx`, `<Garden kind="dog" suit>`, `npm run art:dog` → `dogArt.ts`; mockups `design/dog-deck/`); waiting for the owner to check it |
| 46. The Pug + Terrier deck runs the games | Built Dec 4: every screen checked; GARDEN_CAST gained `sleeper` (Home's napping wheaten terrier), `second` (the white terrier: Dominoes, Pond Hop) and `king` (Pond Hop's third opponent, the King wheaten terrier); `restingEyes(deck)` keeps dogs' eyes open on Home, About, the icons, Speed and waiting opponents (wins, Aces and sleepers keep their closed eyes); waiting for the owner to check it |
| 47. Driftwood card backs for every deck, and the dog deck's backs | Built Dec 4 after the owner approved the mockup (`design/driftwood-backs/backs.html`, now drawn from the app's own code): `src/cards/DriftwoodBacks.tsx` (`DRIFTWOOD_BACKS`: Driftwood shore `drift<Deck>`, Tide watch `driftCats`; Paddle, Princess cushion, First snow, Dog bed, Stick hunt) and `koiDogs` in `KoiBacks.tsx`; all 42 deck-and-palette backs differ now; waiting for the owner to check it on the phone |
| 48. Bubble Pals on two phones, and the shared race pieces | Built Dec 8 (`together/race.ts`, `useRace.ts`, `session.ts`, `Connect.tsx`); tested with two Playwright pages; waiting for the owner and a friend to try it on two phones (and on a hotspot) |
| 49. Tide Swap on two phones | Built Dec 8 on the shared pieces (`games/falling/useFriendGame.ts`, `FriendCards.tsx`); the owner and friends played it; Dec 12 made it a race to clear the columns, best of three (owner's ask; tested with two Playwright pages against `wrangler dev`); waiting for the owner to try that |
| 50. Online play with room codes (PLAN.md "Playing online with room codes") | Built Dec 11: `worker/` (live at tidepool-rooms.drnightphlox.workers.dev, deployed by `rooms.yml`), `together/rooms.ts`, Connect's online steps; tested with two Playwright pages against `wrangler dev`; no relay yet (needs the owner's TURN key); waiting for the owner and a friend to try it on different networks |
| 51. Pond Hop for up to four phones, joining by room code | Built Dec 11 (`games/pondhop/table.ts`; the table parts moved to `together/` with Fishy); tested with three Playwright pages against `wrangler dev`; waiting for the owner and friends to try it |
| 52. Go on two phones, joining by room code | Built Dec 11 on the shared table (`games/go/table.ts`, `maxSeats: 2`); tested with two Playwright pages against `wrangler dev`; waiting for the owner and a friend to try it |
| 53. Dominoes for up to three phones, joining by room code | Built Dec 11 on the shared table (`games/dominoes/table.ts`, `maxSeats: 3`); tested with three Playwright pages against `wrangler dev` (Draw, and All Fives with a computer); waiting for the owner and friends to try it |
| 54. Speed with a friend, joining by room code | Built Dec 11 on the shared table (`games/speed/table.ts`, `maxSeats: 2`); tested with two Playwright pages against `wrangler dev`; waiting for the owner and a friend to try it |

## Where things stand (Dec 4)

The owner is building the Pug + Terrier deck and the Driftwood palette (phases 44–47) as a gift for a friend; read
PLAN.md "Driftwood palette and the Pug + Terrier deck" first. Steps 1 to 4 (44–47) are live; the owner checks each on the phone. The
art export (`npm run art:export`) doesn't have the new backs yet; re-export file 06 with `--only` if the owner asks for them. Also live Dec 4: the
waving character stays beside every tip on Home. Nothing is uncommitted.

## Where things stand (Nov 17, written to start a fresh session)

Since phase 41 the work has been the owner's requests, each pushed to `main` with a What's new line (all under
"Decisions" below): Tide Swap's flick-down drop, bottom-shell pairs, the tide going out with a Tidy bonus and its tide
animation; Coral Stack's unlocking shapes and colors; Pond Hop's gliding manta (Lagoon), tentacle (Coral Reef) and
visible hop ripples; the What's new page and four tips on Home; no pull-to-refresh; Solitaire's smarter hints, the
"No moves left" card and the Tap to play switch; and the update bar on Home.

Waiting on the owner:
- Checking on the phone: everything above, plus phases 34 (Bubble Pals Versus), 36 and 38 (Coral Stack, Tide Swap).
  Fix what they find.
- Art: file 12 (`12-water-life.svg`: tide crest, tide foam, Coral Reef tentacle; stand-ins in `art/WaterLife.tsx`),
  sent to them Nov 7, and files 03, 05–07, 10–11 (file 09: the owner's pier, snow-cap and koi changes are in, Nov 22;
  file 04: the moths are in, the toadstools still to come; see Decisions). Import each like file 08 and add it to `OWNER_FILES`. On Nov 21–22 they
  asked again, from the phone, for files 04 (toadstool and moth), 03 (bee and sloth), 05 (cats) and 09 (ponds): each
  was re-exported fresh with `--only` (only the clubs symbol differed from the committed copy; frames unchanged, so
  `manifest.json` still matches) and sent with SendUserFile, and `design/art-export/` was put back as committed. They
  now redraw in **Boxy SVG** on the phone, not Illustrator: when these come back, check how Boxy writes group ids,
  transforms, styles and opacity before reusing the Illustrator import scripts (the `s`-curve repair may not be needed,
  but see-through fills must survive: file 08's ponds came back with black holes). For file 09 they were told to
  redraw only the water, rocks and piers; the holes, corners, marbles and lily pads are the app's own drawing.
- Offered, no answer yet: a Tap to play switch for Dominoes too (same pick-up-then-place play as Solitaire had).
- Testers' feedback on Fishy (phase 31).

Next phases when the owner is ready (the owner's order, Dec 8): 48 Bubble Pals and 49 Tide Swap on two phones are built (waiting for their check on two phones), then 50 online play with room codes (Dec 8: the owner chose a tiny room-code service on Cloudflare that keeps nothing, and to stay on the website rather than an app for now; built Dec 11, the relay still to turn on), then 51 Pond Hop for up to four phones by room code, then 39 (Fishy on two phones), Go and Dominoes on two phones.

Working with the owner: they work from the phone, so send screenshots (SendUserFile) and give steps to try it. Ask
before widening a change beyond what was asked (Nov 17: the pull-to-refresh fix went app-wide without saying so, and
took refresh away from Home; the owner chose the update bar over bringing it back). When they say "advise first" or
"talk before you commit", don't commit until they answer.

Phases 25–28 come from the PLAN.md sections "Game 5: Dominoes" and "Game 6: Pond Hop" (mockups `design/dominoes.png`,
`design/pond-hop.png`). Pond Hop is our own game in the Aggravation family, not a copy of Aggravation: keep its own board,
name and lily pad hops.
Phases 22–24 come from the PLAN.md section "Cats deck"; the cats and their backs come from `design/garden-mockup/cats.js`.
Phases 17–21 come from the PLAN.md section "Honeycomb and Forest palettes, Bee + Sloth and Mushroom + Moth decks".
The bee, sloth, toadstool and luna moth art and the 14 new card backs come from `design/garden-mockup/art.js` and
`backs.js` (Claude's mockup, approved by the owner); port them exactly.
Phases 12–16 come from the PLAN.md section "Winter palette and the Fox + Owl deck" (16: "Card backs follow the palette"). The fox and owl art comes only
from the owner's drawings: since Nov 5 their redrawn `design/art-export/02-characters-fox-owl.svg` (see Decisions);
`design/fox-owl-deck.svg` was the first version. Never redraw it by hand.

Phase 29 onward comes from the PLAN.md section "Playing together on two phones". The version from before that work is
commit `a977a86` in `main`'s history (it was also the branch `before-multiplayer`). Push to `main` and nowhere else.
As of Nov 2, GitHub still lists `before-multiplayer` and `claude/phone-app-setup-l9gxns` (old copies; never push to them).
A cloud session may be told to work on its own `ccr-…` branch and its stop hook may complain about "unpushed commits"
there: the owner wants everything on `main` (as decided in that session), so commit and push to `main` and ignore the
hook; the owner asked that the side copy be deleted (the environment blocked Claude from doing it).

Work one phase at a time and stop after each so the owner can check it on their phone.

Pond Hop's ponds and the Koi Garden palette (Nov 4, below under Decisions) are built after three rounds of mockups
(`design/pond-palettes/`: `full-ponds`, `shore-ponds`, `koi-ponds`; the owner chose round three); waiting for the owner
to check them on the phone, and for their redraw of `design/art-export/09-pond-hop-ponds.svg`.

Art export (Nov 2): the owner wants no AI art in a public release and will redraw it by hand. `design/art-export/` holds
eight SVGs for Illustrator (characters per deck, card backs, game icons, pieces/ponds/sky/app icon), each piece a named
group in a dashed frame, plus `README.md` (instructions for the owner) and `manifest.json` (frame, scale and source
file per piece). Made by `npm run art:export` from the hidden page `#/art` (`src/screens/ArtSheet.tsx`, lazy-loaded),
which the script opens once per deck; colors are resolved to hex with opacity (Illustrator reads rgba as black),
nested svgs become clipped groups, repeats are merged ("also:"). The owner redrew file 01 (Octo + Manta, all 24 cells),
file 02 (Fox + Owl, all 28 cells, Nov 5) and file 08 (pieces, sky; see Decisions), all in the app; files 03 to 07 are still to come, plus file 12
(`12-water-life.svg`, Nov 7: the tide crest and foam for Tide Swap and Coral Reef's tentacle, stand-ins from
`art/WaterLife.tsx`; import it like file 08, keep the crest and foam tiling sideways and the tentacle's base at the
bottom middle), and file 09, the new
ponds (made after the redesign; the ponds in file 08 are out of date), and file 10, Koi Garden's art (its five backs,
the three koi, the petal and the lantern, all from `art/KoiGarden.tsx` and `cards/KoiBacks.tsx`). Since Nov 4, `npm run art:export -- --only <file>`
writes one file and keeps every other file's manifest entries as they were, and the owner's files (`OWNER_FILES`)
always keep theirs, since the imports map the owner's drawings by those frames: re-exporting all files would shift
the frames of files the owner may be redrawing (e.g. Koi Garden added backs to 06 and a pond to 08's layout). Bring each back the same way (keep
paths as drawn, one transform per cell), add the file to `OWNER_FILES` in `export-art.mjs` so the export never writes
over it, and check every screen it's on.

Go (phases 40–42) is built; the owner checks it next (see "Go screen" under Decisions). The owner hasn't reported on Bubble Pals Versus (phase 34) or the Coral Stack changes yet either; fix
what they find when they do. The owner asked for three falling-block games (Bubble Pals, Coral
Stack, Tide Swap; PLAN.md "Falling-block games", phases 32–38) before Fishy on two phones, which is now phase 39.
Testers' feedback on Fishy (phase 31), especially whether fibs get caught too often, is still to come; fix what they find. All multiplayer decisions are in PLAN.md "Playing together on two phones"; Speed with a friend is planned there but
postponed, and Beggar-My-Neighbour was dropped (no decisions).

The "More games will live here" row left Home with phase 28, as the owner asked (`PlusIcon` went with it; the `dash`
token stays, still tested).

## Owner and device

- The owner goes by "Night" in the app; testers use it too, and see "Hi, friend" until they set a name (see "Testers" below). The owner uses an Android phone (Nothing Phone) with Chrome, not an iPhone,
  and works entirely from the phone, so give step-by-step instructions and keep jargon out.
- Live app: https://dnpart.github.io/tidepool/ (installed from Chrome). Since Nov 17 a bar on Home says when a new
  version is ready and Restart loads it; a phone still on an older version first gets this one the old way, by closing
  and reopening the app (sometimes twice).

## Workflow

- Commit straight to `main`; every push runs `.github/workflows/deploy.yml` (test, build, deploy to Pages).
- Before pushing: `npm test` and `npm run build` (the build also type-checks).
- **What's new (the owner's standing rule, Nov 7):** every change players can see adds a line to `UPDATES` in
  `src/app/whatsNew.ts`, in the same commit: today's date (YYYY-MM-DD) at the top, newest first, one short line in
  players' words ("Tide Swap: swipe down on the columns to drop"). Add to today's entry if there is one. Leave out
  behind-the-scenes work (tests, notes, the art export, mockups). Quote the line to the owner in the reply so they can
  change or drop it. A new line makes the "something new" dot appear again for everyone.
- Speed in Playwright: `page.clock.install()` lets time flow in real time unless you also `pauseAt`, so the
  octopus can change a pile mid-drag; a frozen clock also freezes CSS animations in screenshots.
- Check UI changes in Playwright (preinstalled in cloud sessions) at phone size, e.g. `npx vite preview --port 4173`
  then screenshot `http://localhost:4173/tidepool/#/...`. Tests that seed `localStorage` must navigate away
  from a game screen first, or the open game saves over the seeded data when it unmounts.
- The `#/gallery` page shows every character, card and back, plus a sound board.
- Accessibility audit: `npm i --no-save axe-core`, inject `node_modules/axe-core/axe.min.js` with Playwright and run
  `axe.run` on each screen, with default settings and with Coral Reef dark + XL + high contrast.

## Decisions that differ from or add to PLAN.md

- Driftwood and the Pug + Terrier deck (Dec 2–4, phases 44–47): all decided in PLAN.md "Driftwood palette and the Pug +
  Terrier deck". A gift for a friend of the owner: his fawn pug (a girl, his princess) is the star of anything he'll see,
  his white terrier (a boy) her King. Don't add lashes beyond the Queens, keep front-facing dogs' eyes open (closed eyes
  everywhere confused him), and no outlines on the pale dogs (deep card tints instead). `pondFor(palette, mode)`: Driftwood
  is the only palette whose pond depends on the mode. The friend's page `public/driftwood.html` is built by
  `node design/dog-deck/build.mjs` (kept out of the precache and the navigation fallback in `vite.config.ts`).

- Face-card creatures are 58px (plan says 62) so manta wingtips keep clear of the frame, matching the mockup.
- Card backs below 80px wide drop the 3×4 creature grid (it turns to mush) and show border plus sparkle
  (Starry sea) or the sleepy octopus (Night tide).
- Foundation slots are fixed per suit in the order hearts, diamonds, spades, clubs, so empty slots can show
  a faint suit outline.
- Solitaire and Dominoes never place a card or tile by themselves (the owner asked for this after phase 28): you drag it,
  or tap it to pick it up and then tap where it goes. Solitaire's `tapOnCard` / `tapOnPile` in `rules.ts` decide what a
  tap does (pick up, move, put down, pick up another card instead, or a shake); empty piles become buttons while cards
  are picked up, and any change to the game puts picked-up cards down. Tapping a foundation card with nothing picked up
  still does nothing (drag to bring one back down). `autoMoveTarget` isn't used by the hint any more (see below).
  Solitaire's Tap to play (Nov 17, the owner asked for it as a menu switch, off by default): with it on, one tap sends
  a card (with any run on it) to `tapToPlayTarget` (`autoMoveTarget`: foundation first, then a column with cards, then
  an empty one; never a King with nothing under it into another empty column, never a foundation card), or shakes it
  if it fits nowhere; pick-up mode isn't used. Saved with the game as `qp` (`quickPlay`); older saves read as off.
  A line under the switch says what a tap does.
- Solitaire's `.table` has `isolation: isolate`: cards use z-indexes up to 2000+ (dragging), and without it they drew over
  the game menu (a tester hit this). Any new table with z-indexed cards needs the same.
- Auto finish always draws one card at a time, even on Draw 3, so it cannot loop forever.
- Solitaire hints and lost games (Nov 17, the owner asked: the hint should stop when nothing helps, and a lost game
  should say so and offer Restart this game / New game / Quit). `analyze` in `rules.ts` gives `{ hint, lost }`.
  Progress is a face-down card turned over or more cards on the foundations than `bestSoFar` (the most since the last
  card turned over), so a card taken down and put back up isn't progress and hints can't circle (they did, in about a
  third of games, until this). The hint is a move that makes progress at once, else the first move of the shortest
  line to progress (`findProgress`, a breadth-first search) without taking cards off the foundations, else with
  (only cards some lower card of the other color could still need). No line at all means lost, which is a proof:
  winning needs all 52 up. The search treats the draw pile as one line (waste then stock; drawing doesn't change it,
  `talonOf`) and plays any card it can bring to the top (`reachableInTalon`: all with Draw 1, every third with Draw 3,
  as the deal goes), its first move then a draw; columns are sorted in its position key. It stops at `SEARCH_LIMIT`
  (20,000 positions) and then gives no hint but doesn't call the game lost. Over 40 deals followed by hints: 24 won, 15
  lost, 1 undecided, none circling; most checks take milliseconds, the worst about 2s here, so the screen runs it in a
  worker (`analysisWorker.ts`, `useAnalysis`; precached), Hint disabled until the answer for the position arrives.
  The old "draw" fallback hint and the "No moves left" toast are gone. `StuckCard` (sleepy octopus / Hearts fox /
  garden red, `boop`) shows 700ms after a losing move; `restart(game)` is the first history position (the deal).
- Whoosh and card-flip gains were raised so all sounds have similar loudness; every sound is under 0.4s.
- A global click handler (`sound/useTapSounds.ts`) bloops on buttons, links, switches and radios.
  Elements with `data-silent` play their own sound instead.
  It also wakes the AudioContext on every pointerdown, pointerup, touchend and keydown (not just the first), and
  `unlockAudio` resumes any state but 'running' (iPhones use 'interrupted' after a call or the background) and replaces a
  closed context. Added after a tester said sounds didn't work (Nov 2): all 14 played fine in Chrome, so the cause was
  likely on their phone. An iPhone on silent mutes web audio entirely; we leave that as is (forcing playback would
  stop the person's music).
- A dark-mode card shadow uses black instead of the pale ink color.
- Speed opens with a "Ready for a race?" card and Start button, so the octopus doesn't start before you look.
  It also pauses itself when the menu is open or the app goes to the background.
- Speed's "you were faster" sound plays when your card takes the pile the octopus had planned to play on;
  otherwise your plays use the land sound. The octopus's plays make a soft flip tick.
- Speed deadlock (not in the plan): if a stalemate has nothing to recycle, each draw pile gives its top card to
  a center pile; if that is impossible too, whoever has fewer cards left wins, and you win a tie.
- Speed games are not saved mid-race (they are real time); only the pace is saved, in `tidepool.speed`.
- Card tables (Solitaire, Speed, Tide Pairs, Blackjack, Dominoes) use the palette's `bg` in dark mode (Lagoon's is
  #0D1A2B). They used to be that navy in every palette; the owner noticed Solitaire didn't follow the palette (Nov 2).
- Contrast fixes from the polish pass: red rank text uses `--rank-hearts` / `--rank-diamonds` (darker than the
  symbol colors, darker still with high contrast), and high contrast in light mode darkens the accent.
  `theme/tokens.test.ts` checks every combination; keep it passing when touching colors.
- No pull-to-refresh (Nov 17): `overscroll-behavior: none` on `html` in global.css. It used to be on `body` only, which
  Chrome ignores for the page (it reads the root element), so dragging down outside a game's touch area reloaded the
  installed app and restarted the game (the owner hit it in Coral Stack). It's off on every screen, Home included; the
  owner chose the update bar (below) over keeping pull-down on the menu pages.
- Update bar (Nov 17): vite-plugin-pwa is in `prompt` mode, so a new version downloads and waits. `main.tsx` registers
  it (`virtual:pwa-register`), checks for one each time the app comes back on screen and every 30 minutes, and hands
  `markUpdateReady` (`app/updates.ts`) the switch; Home's `UpdateBar` ("A new version of Tidepool is ready." +
  Restart, under the greeting, never on a game screen) calls `applyUpdate`, which tells the waiting worker to take over
  and reloads. Closing and reopening the app still works too. Tested end to end in Playwright: build A open, build B
  built, the bar showed while A ran, Restart loaded B. The What's new tip and page now point to the bar.
- `data-reduce-motion` on `<html>` reflects the setting or the phone's preference. The theme-color meta follows `bg`.
- Speed's table is `inert` while dimmed (paused or menu open). Game screens use `<main>` as their root.
- Tide Pairs cards always use the compact layout (`<Card compact>`: index plus one big creature), since the
  creature is what you remember; matched cards switch to happy eyes (`<Card eyes>`).
- Tide Pairs board size: picking a size before the first flip redeals at once; mid-game it applies to the next
  game. A pending miss isn't saved, so those two cards come back face down after a restart.
- Playwright `addInitScript` reruns on every reload, so seed settings there only once per test.
- Blackjack rules details not spelled out in the plan: your hand stops automatically at 21; if every hand busts
  the dealer only turns the hole card; only identical ranks split (K and Q don't); a split Ace + 10 is 21, not
  blackjack; a blackjack counts as a win in the tally; if the shoe ever empties mid-round, the cards not on the
  table are reshuffled. Hints follow basic strategy for "dealer stands on soft 17, no doubling".
- The Blackjack screen drives the dealer with `dealerStep` (one card per 500ms), not `playDealer`, so draws can be seen.
- Blackjack screen: the first button says "Deal", then "Next hand". New shoe keeps the tally and needs a second
  tap mid-hand. A loss without a bust and a push are silent; a bust plays the gentle double low note.
  Before the hole card turns, the dealer's label reads "Showing 9" (or "Showing an Ace").
- Winter: `skyFor(palette, mode)` in `theme/tokens.ts` picks the sky; Winter has separate light and dark snow layers
  (different counts and flake styles) that crossfade like clouds and stars. Flakes fall to `100vh + 36px`, so the snow
  covers any phone height. The Winter palette tile's third swatch is the dark accent (#8CC3EC), not `octo`.
- Octopus and manta (Nov 2): drawn from the owner's redrawn `design/art-export/01-characters-octo-manta.svg`, imported
  by `npm run art:octo` (`scripts/octo-manta-art.mjs`, uses Playwright's Chromium for shape boxes) into
  `src/art/octoMantaArt.ts`: every path as drawn, one transform per cell (frame 256 × 272 at 4 units per viewBox unit),
  each shape tagged `body`, `eyes` (eyes, highlights, lashes, brows), `cheeks` (white, suit-shaped) or `crown` (the gold
  crown and what's inside it), plus the Hearts→Diamonds and Spades→Clubs body recolors. `recipeFor` in `Creature.tsx`
  picks the cell (Ace / number / Jack / Queen / King by suit, Waving, Sleepy, Sleepy_manta), the suit from the nearest
  body color (`color` no longer tints freely: #F4A6BE draws Hearts pink, the dark theme's manta draws Spades), borrows
  other eyes from the cell that has them, the suit's cheeks when a pose is recolored, and the Queen or King crown for the
  waving octopus. Card characters use their own cell untouched (tested). `badge`, `badgeColor`, `jewel` and the bow
  tie's color are kept as props but the art decides (the owner's Aces have no badge). `creatureBounds` replaced the
  fixed octopus/manta numbers in `contentBounds`. The PLAN.md "Characters" shapes are gone. The owner's Aces have no
  suit badge on purpose (Nov 2). The game icons still use the old octopus until the owner redraws file 07.
- Illustrator's Save As SVG writes some smooth points with the "s" shorthand even when the two handles differ in
  length, so browsers draw those curves wrong (a sharp point on the Hearts King's tentacle tip; kinks in the happy eyes,
  hooks on the manta's stripes and wingtips), though Illustrator shows them right. `scripts/repair-smooth-curves.mjs`
  runs inside `art:octo` (and should in every future import): for each "s" curve it finds the same shape in another
  cell (the owner copies bodies between cells) and takes that copy's written-out handle when it points the same way but
  differs in length. ~240 handles repaired in file 01; shapes drawn only once can't be repaired this way (none looked
  wrong). Use it for files 02–08 too.
- App icon (Nov 2, the owner asked): `npm run art:icon` (`scripts/app-icon.mjs`, Node's strip-types) draws the owner's
  happy Hearts octopus (number cards cell) on Lagoon's light background into `public/icon.svg` and the three PNGs
  (512 is also the maskable one; the octopus stays inside the middle 80%).
- Game and sky pieces (Nov 4): the owner's file 08 is imported by `npm run art:pieces` (`scripts/pieces-art.mjs`) into
  `src/art/piecesArt.ts` (every shape as drawn, one transform per piece from the manifest's frame, viewBox and scale,
  gradients kept) and drawn with `<ArtPiece id recolor>` (`art/Piece.tsx`), which gives each drawing its own gradient
  ids. In use: the nine `Friend` kinds (the owner's friends now have little faces, by their choice), Coral Stack's
  `Block`, Pond Hop's `Marble`, the sky's `Cloud` (the owner's gradient; it no longer takes a color), `Crystal`
  (recolored from #8fb2d0 to the theme's crystal color; its strokeWidth prop does nothing now) and the falling leaf
  (recolored per leaf). `FriendDefs` is gone. The owner joined the clubs into one shape (so outlines like Solitaire's empty
  foundation don't cross inside); it lost its group id and sits loose in `Game_pieces_Suit_symbols`, and was missed at
  first ("unchanged"), then copied into `SUIT_PATHS.clubs` by hand on Nov 5 (scaled from its frame into 24 × 24).
  The other three suits really are unchanged. Not imported: the ponds: the owner
  touched up the track's lily pads and asked for mockups of ponds that fill the whole circle before anything changes
  (`design/pond-palettes/full-ponds.html`). The ponds in file 08 came back with black holes and corners (Illustrator
  dropped their fill-opacity); don't import them as they are.
- Pond Hop's water life (Nov 7, the owner's choice): Lagoon's pond has a manta gliding under the water, Coral Reef's a
  tentacle curling up (`WaterLife.tsx`, `waterLifeFor(palette)`, Board's `life` prop; only while `swim`, so nothing with
  Reduce motion). The manta is the owner's manta drawing (`CreatureArt`) turned to a blurred silhouette (a flood-and-
  composite filter, #1F5F6A at 0.26 light, #04181D at 0.5 dark), gliding a gentle curve (`makeGlide` / `glideAt`) in from
  beyond the rocks, through the middle and out, 10–14s, wings slowly beating, 5–11s apart, first after 2–4s; frames go
  straight to the svg like the koi. The tentacle is a stand-in (`art/WaterLife.tsx` `Tentacle`, 40 × 80, base at the
  bottom middle; file 12 of the art export): it rises at one of `TENTACLE_SPOTS` (between the piers and the hop lines,
  radius 52 or 68), sways and sinks over 3.4s with a ring at the waterline each way, 4–9s apart. Both are clipped to
  the pond and drawn under the piers and lily pads. Hop marks on water (Lagoon, Coral Reef, Forest, Koi Garden), also
  Nov 7, since the white rings were lost on Lagoon's pale water: a wake (two lines drawn with the marble), five rings
  of radius 20 over 1.1s along the path, and a splash where it lands (a ring and six drops); Lagoon and Coral Reef's
  light water uses `ripple` #3E8F9C. Reduce motion keeps the rings' and wake's fade and drops the splash.
- The owner's file 09 changes (Nov 22, drawn in Boxy SVG and uploaded straight to GitHub as "Add files via upload"):
  Boxy keeps group ids, frames and see-through fills, but writes many transforms as CSS (`transform-origin`,
  `transform-box: fill-box`) and adds `visibility="hidden"` for anything hidden with the eye button (the owner hides
  things by accident: a Winter rock, a Koi hop line, a marble; ignore those). Its layout differs line by line, so compare
  drawings by rendering and by shape (normalize numbers and styles), never with a text diff. What the owner changed:
  longer piers (now `to = 127`, under the rocks, every pond; the owner chose all of them), snow caps on Winter's posts
  (r 2.24, offset +1.45, +0.7 in the pier's frame, as drawn), and a new koi drawn loose on the page beside the Koi dark
  pond. The koi replaced the old shiro and is now every koi's shape: `npm run art:koi` (`scripts/koi-art.mjs`) reads the
  one loose group outside Art, works out each shape's transform in Chromium (so the CSS transforms resolve), sorts roles
  by color and size (gray path body, tan tail / fins, unfilled whiskers, big dark ellipses patches (the owner's word),
  small dark ellipse an eye, small gray ellipse the other eye, sitting on the head patch: `patchEye`), and writes
  `src/art/koiArt.ts` in the old KoiFish frame (nose 14, tail tip -21, so every `s` and spot is unchanged; matched the
  drawing to a few edge pixels). `KoiFish` recolors it per kind; shiro takes the owner's colors (#D8D8D8 body, #BBAB99
  fins, #2C2C2C patches), and `patchEye` is dark on kohaku and orange (no black patch under it). The tail sways about
  `KOI_TAIL_ROOT` (-9.97, 0). The card backs use the new koi too. File 09's ponds are still the app's own drawing; only
  these changes were taken from it.
- The owner's moths and royal parts (Nov 22, file 04, Boxy SVG, uploaded to GitHub): this time the owner drew whole
  characters loose on the page and titled every group (Luna Moth, Wing, Body, Head, Eye, Shine, Shadow, Antenne, Legs,
  Eyes), which made the import easy; ask for titled groups again. Three moths, left to right: Clubs (wings #BFE7B0, coral
  edges, orange antennae), Spades (mint, periwinkle, purple) and the Spades moth with closed curved eyes (sleepy; the owner
  chose it for happy too until they draw one). `npm run art:moth` (`scripts/moth-art.mjs`) writes `src/art/mothArt.ts`:
  shapes as drawn with roles from the titles, laid 60 wide on x 32 standing on y 60, plus `MOTH_ANCHORS`. The moth has no
  cheeks, wing spots, wave or Ace badge any more (the owner's moth has none; their Aces never had badges). The owner then
  asked that every crown, bow tie and mustache be theirs (the octopus and fox ones) on all garden decks and cats, not
  Claude's: `npm run art:royal` (`scripts/royal-art.mjs`, reads `octoMantaArt.ts`) writes `src/art/royalArt.ts`: per-suit
  Queen and King crowns, the Hearts Jack's bow tie (recolored to the suit color, its outline and knot `shade` 0.75) and the
  Hearts King's mustache. `gardenParts.tsx` fits them. Crowns follow the owner's rule (their first try was too big):
  the crown's bottom corners line up with the edges of the head, as on their octopus, so `CROWN_FIT` gives each
  character's [bottom, width] per hat, the width measured as the head's width at the crown's bottom (the bottom 6% of
  the head's height into it, the Queen's half a unit higher; the moth's just above its eyes, so its crowns are small,
  9.2 wide; its Queen's sits as low as its King's to cover the bottom of the antennae, the owner's call on Nov 23). The moth Queen also
  has the owner's lashes (`ROYAL_LASHES`, from the Spades Queen manta, `Lash` in gardenParts: sized by each eye's width at its
  top outer corner, in the eye's color, drawn after the eyes and before the shine; Nov 23). `BowTie` 13.6 wide; `Mustache` 11 wide, light on the black cat only. The moth's bow tie is 10.5
  under the head, its mustache 8.5. `contentBounds` was re-measured for these. `Garden.test.tsx` now
  compares the sloth, bee, toadstool and cats with the mockup only without crowns and bow ties, and checks the owner's
  parts and moth separately; `PaletteBacks.test.tsx` draws the app's moth into the mockup's backs. Files 04 and 09 are in
  `OWNER_FILES`. The toadstools in file 04 are still to come. On Nov 23 the owner asked for a fresh file 04 to draw the toadstools on
  without conflicts: `--only` now exports even an owner's file, so `npm run art:export -- --only
  04-characters-mushroom-moth.svg` wrote it (24 cells: identical moth poses merged, see "also:"; its manifest frames
  changed, every other file's stayed) and it was committed and sent. `art:moth` reads the owner's loose moths from commit
  9ee98af, so uploads of the fresh sheet can't break it; import the toadstools from the new sheet's cells and frames.
- The cats' new faces (Nov 27, the owner asked, and approved each round from screenshots before the commit): the eyes
  and blush are the owner's fox's, borrowed from file 02 at runtime in `Cat.tsx` (`FOX_EYES`: open from
  `Hearts_number_cards`, happy `Hearts_Ace`, sleepy `Sleepy_fox`, a Queen's from `Hearts_Queen` / `Cheering_Queen_fox`
  with their lashes), placed by the fox's nose onto the cat's (`EYE_SCALE` 1.02). Open eyes get a thin pointed slit pupil
  (`SLIT`, #16141B) between the eye and its shine, for a cat look (the owner's ask). The fox's dark eyes would vanish on
  the black cat and the Siamese's mask, so theirs take the old iris color (gold, blue); closed lines and lashes take the
  cat's ink. Blush is each suit's own shape at 0.85 (`BLUSH_CELL`: the foxes' hearts and diamonds, the owls' spades and
  clubs), at ±12.5 under the eyes; whiskers moved out to start beside it (15 to 21 from the middle). Mouth line 0.5 thick,
  like the fox's. No light side any more (the owner: flat, to match the new style); the Siamese's hip patch and the
  calico's outline stay. The waving cat raises the Waving fox's paw as drawn (its arm stroke and the pink pads, not the
  fox's same-pink inner ears), on the viewer's left like the fox, the arm in fur (the Siamese's in its dark point color,
  the calico's patch orange with no outline, so it blends into the orange patch it rises from: the owner's call, tried
  before taking the calico's outline off), pads the cat's inner pink; the paw that was under it is hidden. A maneki-neko paw was tried
  first and turned down. `Garden.test.tsx` no longer compares cats with `cats.js`; it checks they draw the fox's shapes,
  and `PaletteBacks.test.tsx` draws the app's cats into the mockup's backs, as it does the moth.
- Gone fishing (Nov 27, the owner's idea) replaced the Cats deck's Lagoon back, the Fishbowl (id still `fishbowl`):
  a koi pond seen from above with the owner's koi (kohaku, orange, shiro; one kohaku at play size), Pond Hop's own rocks
  all round the edge (the owner: "just like the pond hop game"; `Rock` exported from `Pond.tsx`, Lagoon light colors,
  scaled 0.5 / 0.75 and spaced as on the board, `pointsAlong` the pond's four curves), and the black cat seen from
  behind, like the desk toys of a cat batting at yarn, sitting on the bottom rocks with its head over the water and its
  tail in the grass, reaching a paw in (rings where it touches). Claude's first version had a wooden dock; the owner
  redrew file 13 in Boxy (uploaded as 97478be, now in `OWNER_FILES`): no dock (its gap filled with rocks), their own
  grass (`GRASS` in `PaletteBacks.tsx`, rounded blades, #7CC08A, 3.75 wide, as drawn in card units; the blade that
  touched the cat's tail was taken out at their request), two lily pads where they put them, then swapped for Pond
  Hop's (their file 08 pads, `LILY_PADS`: two of the four, placed by the notch's point, 8 across), and their cat, drawn loose on the page beside the box with titled parts (Body, Tail, Paw, Head, Ear):
  `npm run art:catback` (`scripts/cat-back-art.mjs`, reads that commit's copy) writes `src/art/catBackArt.ts`, each shape
  as drawn with one transform (Chromium resolves Boxy's CSS transform-origin) into a frame with the body's bottom middle
  at (0, 0) at a sixth of the page's size, plus `CAT_BACK_PAW`, the paw's tip. `CatFromBehind` in `Cat.tsx` draws it
  (black cat only, no whiskers, as drawn); the back places it at 0.7 (0.8 at play size, where the grass and lily pads
  are left out). `PaletteBacks.test.tsx` skips this back (`OWN_ART`): nothing in the mockup to match.
- The other four Cats backs seen from above too (Nov 27, the owner asked after Gone fishing), each with the owner's cat
  from behind (`CatFromBehind suit mirror uid`: `BACK_COAT` recolors it per cat, head a shade lighter than the body as
  the owner drew it; the tabby gets back and head stripes and the calico orange and black patches, clipped to the body
  and head; the Siamese's ears, arm and tail are its dark points, and its arm goes under the body, the owner's call;
  `mirror` reaches with the other paw). `catAt` / `SeatedCat` in `PaletteBacks.tsx` place it (0.7, 0.8 at play size).
  Yarn ball: the tabby (mirrored) batting a yarn ball whose loose end wanders over the rug. Snow day: the Siamese in the
  snow (soft drifts, pawprints leading in) reaching for a snowflake. Sunbeam: the calico (mirrored) on a plank floor in
  the sunbeam reaching for a little bee seen from above. Night prowl: the black cat on a log seen from above, reaching for
  a firefly, more fireflies, grass tufts (`tuft`) and pawprints. All five are in `OWN_ART` in `PaletteBacks.test.tsx`.
  Koi watch (Cats deck, Koi Garden; `KoiBacks.tsx`) followed on Nov 28: the owner wants cats on card backs only from
  behind, so its calico sits on the rock seen from behind (0.7, 0.8 at play size), reaching into the pond by the kohaku,
  with rings at its paw; the other decks' Koi garden backs are unchanged.
  Seen from behind, the calico's orange side is on the viewer's right and its black side on the left (the owner, Nov 28:
  turned around, its spots swap sides): `BACK_COAT.diamonds` and its patches, kept on those sides when `mirror`ed.
- Pond Hop's ponds (Nov 4, round three of the mockups): `Pond.tsx` draws the water to radius 126 (`POND`), one rock per
  track hole as its edge (`Stone`, shaped by a steady hash of the hole: sandy, snow-capped, mossy, river stones; wax
  comb cells round the honey), a pier per home lane from radius 50 to 118 (boards, snowy boardwalk, log, comb strip,
  or for koi pale boards between red rails), the owner's four lily pads (`lilyPads` piece, from their file 08 ponds) and
  the water's own marks (ripples, leaves, koi, cracks and glints, honey shine). `POND_LOOK` in `board.ts` replaced
  `ICE`/`FOREST`/`HONEY`. The middle is open water; the old center lily pad, the snow and the comb ring are gone. Hop
  marks: ripples now on Lagoon's water and the koi pond too (three rings spread across the whole hop), skate mark on
  ice, honey trail. Koi hops splash. Home spots on the piers are drawn at 0.85 opacity so they show on wood.
- Koi Garden palette (`koi`, Nov 4, made with the Cats deck in mind but works with every deck): stone and moss greens,
  accent #B8432C light / #F39A7C dark (brightened from the mockup's #F08C6C to pass 7:1 in high contrast dark), high
  contrast ink #0D201E, accent #8E3220. Sky `petals` by day (16 cherry petals, `makePetals`, falling like leaves) and
  `lanterns` by night (7 paper lanterns drifting up and glowing, `makeLanterns`), tokens `petal` and `lantern` (null
  elsewhere). Card backs in `cards/KoiBacks.tsx` (`KOI_BACKS`, outside PALETTE_BACKS so the backs.js master test doesn't
  apply): one koi pond scene with each deck's friend on a rock (octopus, fox, sloth, toadstool; the calico for Cats,
  named "Koi watch"; the others "Koi garden"). Its pond is `koi`. The koi, petal and lantern
  are shared drawings in `art/KoiGarden.tsx` (`KoiFish` kinds kohaku, orange, shiro; `Petal`; `Lantern`, an svg now,
  not a CSS shape, so it can be exported and redrawn); 11 lanterns, since most sit behind the cards.
- The koi swim in Pond Hop's koi pond (Nov 5, the owner asked). `games/pondhop/koiSwim.ts` steps them (`restingKoi`, the
  still picture's spots, then `swim`): each wanders on its own slow turns and speed (about 10–17 units a second, at most
  1.3 radians a second of turning), steers back past radius 72, never goes past 98 (`SWIM_MAX`, clear of the rocks), and
  edges away from a koi within 34. `KoiSchool` in `Pond.tsx` runs it at about 30 frames a second, writing transforms
  straight to the svg (not through React); they pass under the bridges and lily pads. The tail sways about its root
  (-15, 0): `KoiFish` takes `tailRef` and then puts the tail in its own group (the card backs and art sheet don't, so
  they're unchanged). `Board`'s `swim` prop is `!reduced`; with Reduce motion the koi rest. When the owner redraws the
  koi (file 10), the tail must stay its own shape, rooted at the body's back end, so it can keep swaying.
- Bubble Pals' junk is pebbles, not clams (Nov 4, the owner's call: in Tide Swap clams are the reward, so the same word
  meant opposite things). Renamed all the way through Bubble Pals (cell `'pebble'`, `pebbles` in events, "3 pebbles
  coming", rules text) and its PLAN.md section; the `clam` Friend kind is gone. Tide Swap keeps its clams and pebbles.
- Fox + Owl art (Nov 5): the owner redrew file 02, all 28 cells, imported by `npm run art:fox` (`scripts/fox-owl-art.mjs`,
  like `art:octo`: Playwright's Chromium for boxes, `repair-smooth-curves` first, 71 handles repaired) into
  `src/art/foxOwlArt.ts`: every shape as drawn, one transform per cell (the manifest's frame, 4 units per viewBox unit),
  each tagged `eyes` (the dark shapes to one side of the character's middle in the eye band, plus anything inside one:
  irises, highlights, lashes, closed or happy lines) or `body`. The owner pasted the new "Diamonds fox, open eyes" outside
  its group, over the old drawing still in the group; the import uses a loose top-level drawing for the cell it sits
  in. The new look: the Hearts fox is pale, the Diamonds fox blue-gray, Spades owls lavender, Clubs owls pale green;
  number cards have open eyes, Aces happy ones, and no badges (the art decides, like the octopus). `recipeFor` in
  `FoxOwl.tsx` picks the cell (`<Suit>_Ace/number_cards/Jack/Queen/King`, `Diamonds_fox_open_eyes` for a Diamonds fox
  asked for open eyes, `Waving_fox` for any waving fox (pale, even where it used to be the Diamonds fox, like Home and Speed's start and end cards: the owner's choice, Nov 5), `Sleepy_fox` for the Hearts fox, `Cheering_Queen_fox` for the
  happy Hearts Queen, `Sleepy_owl` (Clubs) / `Sleepy_owl_spades`, `Happy_King_owl` / `Sleepy_King_owl` for Spades) and
  otherwise borrows eyes (happy from the suit's Ace, sleepy from the sleepy cell, open from the number cards), moved
  across to line up with the eyes they replace. `badge`, `badgeColor` and the bow tie color are kept as props but do
  nothing. `foxOwlBounds` replaced the fixed fox and owl numbers in `contentBounds`. The old script and its tests
  (composed characters, recolors, shared eye arcs) are in git history before this change.
- Decks: `decks/decks.ts` holds each deck's card colors (`DECKS.sea`, `DECKS.arctic`); `SUIT_STYLE` in `cards/deck.ts`
  is the sea deck plus teams, kept for the sea-only places. `Card` and `CardBack` read the deck from Settings
  (`useDeck()`), or take a `deck` prop. Rank text uses `--rank-<deck>-<suit>`, set by ThemeProvider for both decks and
  both contrast levels (this replaced `--rank-hearts` / `--rank-diamonds` in global.css).
- The deck runs the games: `<DeckCreature sea={...} arctic={...}>` draws whichever matches the chosen deck (with
  `arcticSize` / `arcticStyle` where the mockup differs), and `DECKS[deck].names` supplies the wording ("the fox",
  "the King owl", "snow friends"). Game descriptions in `games/registry.ts` are functions of the deck. The Fox + Owl
  game icons crop the real Hearts fox drawing to its head (`FoxHeadAt`); Speed's second card is the owl from the mockup.
- Speed with Fox + Owl: the Diamonds fox (open eyes when it plays, happy otherwise), the waving fox on the start and end
  cards (happy eyes when you win), and a sleepy Diamonds fox when paused.
- axe's `label-content-name-mismatch` flags face-down Tide Pairs tiles because the turned-away front still holds the
  rank text; it happens with both decks and is a false positive (the tile's label is what screen readers use).
- Card backs follow the palette and deck (`CARD_BACKS` in `decks/decks.ts`, `useCardBack()`); there is no Card back
  setting any more and `cardBack` left the saved settings. `<CardBack>` picks its own back unless given `back`. The four
  new backs (Coral garden, Northern lights, Winter knit, Snowfall) are ported from the approved canvas board with the
  same numbers; the aurora's blur filter id is derived from the card's clip id so every card gets its own.
- Palette ids `honeycomb` and `forest`. Their sky colors are tokens (`comb`, `honey`, `pollen`, `firefly`; null elsewhere), and
  `skyFor` returns `comb`, `leaves` or `fireflies`.
- Bee, sloth, toadstool and luna moth: `<Garden kind suit eyes hat wave badge badgeColor bowtie grass>` in `art/Garden.tsx`
  mirrors `<FoxOwl>`. `Garden.test.tsx` runs `design/garden-mockup/art.js` and checks every pose matches it element by element,
  so change the art in both places (or the master first). The lashes' extra `stroke-width="1.3"` was dropped from the master,
  since the browser always used the first (1.6).
- Deck ids `honey` (Bee + Sloth) and `woodland` (Mushroom + Moth). `GARDEN_CAST` / `isGardenDeck` in `decks/decks.ts` pick the
  species per team, and `Card` draws them with `<GardenAt>`. `SuitColors.faceInk` (moth royals only) recolors the face
  card's rank and suits; the contrast test checks it on the tint.
- `<DeckCreature>` takes a third prop, `garden`, naming a part rather than a species (`gardenProps` in `DeckCreature.tsx`):
  `team: 'red'` (sloth or toadstool, hearts unless a suit is given), `'racer'` (Speed's opponent and Home's sleeper: Spades bee
  or Clubs moth), `'dealer'` (Blackjack, Solitaire's King: Clubs bee or Spades moth), or `'black'` with a card's own suit.
  Like Fox + Owl, Speed's pause shows the sleepy opponent (bee or moth) since its text names it; the other pause screens and
  the Tide Pairs win use the sleepy sloth or toadstool. Icons: `GardenHeadAt` crops the sloth's head or the whole toadstool.
- Cats are a fifth `GardenKind` (`<Garden kind="cat" suit>`), drawn in `art/Cat.tsx`: the calico and the black cat sit up
  (skinny), the orange tabby and the Siamese lie as loaves (fat) (`isLoafCat`); default eyes follow the pose. The owner
  chose this over teams-by-shape, so the Cats teams differ only by color. Crowns, bow ties, badges and
  the light side are shared in `art/gardenParts.tsx`. `Garden.test.tsx` also runs `cats.js` and checks all four cats.
  The black cat's Jack bow tie is the spades tint (#DCDDF0), drawn by `Cat` whatever color it's given.
- Deck id `cats` is a garden deck with `red: 'cat', black: 'cat'`. `GARDEN_CAST` also names the `greeter` (Home's waving
  character: Diamonds sloth or toadstool, orange cat) and `cheer` (Solitaire's Queen: Hearts sloth or toadstool, calico); use
  `team: 'greeter' | 'cheer'` in `<DeckCreature garden>`. `contentBounds` takes the suit, since loaf cats sit 5 units lower.
- The cats' five backs (Fishbowl, Yarn ball, Snow day, Sunbeam, Night prowl) are in `PaletteBacks.tsx` too, checked against
  `CAT_BACKS` in `cats.js`; 25 backs in all.
- The 14 backs from phase 21 live in `cards/PaletteBacks.tsx` (`PALETTE_BACKS` for names and colors, `<PaletteBack>` to draw);
  `CardBack` draws the frame for all 20. `PaletteBacks.test.tsx` runs `design/garden-mockup/backs.js` with the app's own
  octopus, manta, fox and owl and checks every back at both sizes. The first board export nested the octopus and manta in
  their own svg, which drew them 8 viewBox units low; the master now places them there on purpose (the approved look) and
  the export is fixed (re-rendering the board is pixel-identical to `card-backs-all-palettes.png`).
- Dominoes rules: seats are numbers (0 you, 1 first opponent, 2 second) and the rules never ask who is a computer, so a
  person could take a seat later (the owner is interested in two phones playing over the same Wi-Fi with a QR handshake;
  not planned yet). The first play of a round must be the opening tile, by whoever holds it (any double beats a non-double,
  then more pips, then the higher number). Drawing is one tile per `draw`; `takeTurn` plays a whole opponent turn and
  `last` records what it drew and played for the status line. A round is blocked as soon as the boneyard is empty and no
  seat can play. The tally is always three numbers (seats 0–2), so switching opponents keeps it. Opponents' end choice
  goes right when both ends keep the same number of their tiles playable.
- Dominoes screen: `DECKS[deck].names.second` names the second opponent (manta, owl, sloth, toadstool, orange cat);
  `Character` in `DominoesScreen.tsx` draws seat 1 (Speed's opponent), seat 2 (manta, Spades owl, garden `greeter`) or
  seat 0's waving greeter for your win. `layout.ts` lays the snake out with the two end targets inline at its start and
  end (not above the first tile as in the mockup), tiles from 36px down to 16px. Your tiles are dragged onto an end (a drop
  within 30px of a glowing end counts; the first tile goes on a dashed "Start here" spot), or tapped and then the end
  tapped; a drop elsewhere on the table shakes the tile back to your hand. One tap on Draw draws until a tile
  fits; when the boneyard is empty and nothing fits the button becomes Pass. Opponents think 700ms, then their move stays
  in the status line for 900ms; they wait while the menu or Rules is open. Changing opponents before the first tile
  redeals at once, otherwise it applies to the next round. Face-down tiles use the card back's `bg` (`BACKS`, now exported).
- Dominoes All Fives (Nov 5, the owner asked; PLAN.md "All Fives"): `mode` ('draw' | 'fives') and `scores` in the state,
  `last.scored`, `result.bonus` / `result.gameOver`. `endsTotal` / `fivesScore` / `scoreOf`; `nextRound(prev, opponents,
  mode)` carries the scores on unless the game was won or the mode or player count changed. Reaching `FIVES_TARGET` (100)
  ends the game at once; going out or a blocked win scores the others' pips to the nearest 5 (`nearestFive`). In All Fives
  the tally counts games won. No spinner (the layout has two ends). The menu's mode switch works like Opponents (at once
  before the first tile, else next round; saved as `nm`). Computer games last a median of 3 rounds with one opponent, 4 with two.
- Dominoes spinner (Nov 5, the owner asked, tried the mockup and approved it; in the app the same day): in All Fives an
  opening double is the spinner (`spinner` index on the line, arms `up` / `down` stored outward, `End` gains 'up' and
  'down', `openList` lists the open ends). Its top and bottom open once both its sides have a tile; `endsTotal` counts
  every open end (a bare side counts the double twice). `layoutCross` in `layout.ts` lays it out: the spinner standing,
  arms straight until the table edge, then turning clockwise, every zoom (`ZOOMS`) and spinner spot tried and the
  cheapest kept (0.18 a corner, 1 / zoom - 1, a little for straying from the middle). The owner suggested zooming out
  only once it gets bigger. Mockup: `design/dominoes-spinner/spinner.html` (built from `mockup.tsx` by `node
  design/dominoes-spinner/build.mjs`, published as an artifact). The screen draws it in a `.zoom` layer scaled from its
  top-left (a point on the table is the layout's x, y times `scale`, which `endAt` uses for drops); the arms' ends are
  named "top" and "bottom" in words. Only an opening double spins (a later first double doesn't).
- Pond Hop rules: seats as in Dominoes, coming out at `STARTS` [30, 10, 0] (the plan's seating; the mockup had blue and gold
  swapped). A marble's progress is -1 in its corner, 0–39 on the track (0 is its start) and 40–43 in its lane; `holeOf`
  turns it into a track hole. You always roll first. Passing a marble (yours or anyone's) is allowed; only landing matters,
  in the lane too. A hop is one move: it sends home a marble on the pad it lands on and one on the far pad. A 6 rolls again
  even with no move. `roll(state, value)` then `legalMoves` / `move` / `pass`; `takeTurn(state, value)` does an opponent's
  whole roll. Opponent ties: most marbles sent home then furthest along; otherwise the marble furthest behind. Simulated
  games run about 58 of your rolls with one opponent and 74 with two.
- Pond Hop screen: `board.ts` holds the mockup's geometry (360 board, track radius 128, corners and lanes by start), and
  `Board.tsx` draws it with the marbles sliding by CSS transform (a hop slides straight across the pond). Seat characters and
  names come from `games/seats.tsx` (`SeatCharacter`, `seatWho`, `seatLabel`), shared with Dominoes. Your roll: no move
  passes after 1.2s, one move plays itself, more than one shows glowing marbles and holes as `role="button"` targets; a marble
  with two moves (stay on a lily pad or hop) is selected first. Opponents tumble, think 550ms, move, and their move stays in
  the status line for 1s; they wait while the menu or Rules is open. The board takes the room left above the status line
  (150–460px), centered with it in that space. New sounds `splash` (hop) and `boop` (sent home) in `sfx.ts` and the gallery's sound board. A win
  shows Solitaire's Queen and King cheering; a loss the winner, happy.
- Pond Hop's bottom bar is just the die (Nov 4, the owner's call: tapping the die already rolled, and the game menu is
  the button at the top), 68px and centered, with a soft accent ring breathing round it on your turn (still with
  Reduce motion, the ring just stays). The status line says "Your turn: tap the die". Before that the die sat left of
  Roll and Menu (moved there Nov 2: the owner had to scroll down to reach
  Roll and Menu; it couldn't be reproduced in Chrome at any size, so the die's row was removed to free about 85px and the
  board area now clips rather than ever pushing the bar off screen). The die is the color of whoever's turn it is
  (`DIE_COLORS`: the marble colors with white pips, a darker gold so the pips show), the winner's once the game is over;
  tapping it still rolls. The "Tap a glowing spot" hint went with the row; the status line already lists the choices.
- Pond Hop after the owner played it: the rules stay as they are (two dice, more marbles, a pond shortcut and moving by hand
  were offered and turned down: "I just needed to play it more"). It takes up to three opponents so all four corners can
  be filled: seat 3 starts at 20 (bottom right), plays purple marbles (#7A5BC4, not green, which melts into the lily pads)
  and is the deck's King from Blackjack (`names.dealer`, king crown; `SeatCharacter` seat 3). The tally holds four numbers.
  Opponent cards show only the character on a tint of its marble color and its four home dots; the name and color are
  visually hidden for screen readers, and the status line still names who did what.
- Two phones (`src/together/`): `code.ts` packs a WebRTC description into a QR code ("TP1O…" offer, "TP1A…" answer;
  deflate-raw plus URL-safe base64, about 600 characters, QR version 16–17). `link.ts` has `host` / `finishHost` / `join`,
  with no STUN or TURN servers and no trickle (it waits up to 4s for every local address). Its `Channel` keeps messages
  that arrive before the page listens. The page asks for the camera before making a code, since Chrome only lists a
  phone's real local address (rather than an mDNS name) once camera access is granted. `Scanner` uses `BarcodeDetector`
  where it exists (Chrome on Android) and `jsqr` otherwise. It also takes a code from a `tidepool-code` window event,
  which is how Playwright connects two pages without a camera (launch Chromium with `--use-fake-ui-for-media-stream`
  and `--use-fake-device-for-media-stream`). `TogetherScreen` is lazy-loaded so the QR libraries stay out of the main
  bundle. They're still precached for offline use.
- Brave (Android) can't make the two-phone link: its default WebRTC policy hides local addresses. Chrome works. The
  owner plans an APK later; use Capacitor, which bundles the built app so it runs offline from the first launch, rather
  than a Trusted Web Activity, which would show a URL bar because a project Pages site has no root `.well-known`. Build
  it in GitHub Actions so the owner can download it on the phone. Check camera permission and the link inside the
  WebView. Only iPhones would keep using the web link.
- Pond Hop ponds follow the palette, not the deck (`pondFor`: Winter `ice`, Forest `leaves`, Honeycomb `honey`, Lagoon
  and Coral Reef plain `water`). The owner chose look A each time (Nov 2): Winter's from
  `design/winter-pond/frozen-pond.html`, Forest's and Honeycomb's from `design/pond-palettes/ponds.html`. `ICE`, `FOREST`
  and `HONEY` in `board.ts` hold the colors for light and dark; `Board` takes `pond` and `mode`.
  Ice: cracks, glints, frosty edge, snow banked on the rim, the middle lily pad frozen in under a snow clump, snow on the
  track's lily pads. Leaves: deep green water, ripples, four autumn leaves, three reed tufts with cattails, and in dark
  mode three fireflies glowing over it. Honey: a honey pool with a shine and bubbles in a ring of 16 comb cells, and three
  comb cells in the middle instead of the lily pad. The hop lines take each pond's color.
  A hop sets `hop` (from where the marble set off to where it landed) and `HopMark` marks it: a skate mark on ice (two thin
  lines drawn with the marble, then fading), three ripple rings where the path is over Forest's water (`overPond`), each
  starting as the marble passes it, and a honey trail that draws with the marble and slowly fades (sinking back in).
  With Reduce motion they just fade. Hop sounds (`HOP_SOUND` in the screen): `splash` in water, `swish` on ice, `skip`
  (three plips) in Forest, `gloop` in Honeycomb; all are on the gallery's sound board. The owner chose the honey pool
  "with gloop" without mentioning the trail; it was part of look A's hop, so it's in.
- Blackjack card ids in saved data are rank numbers plus suit letter ("13d", not "Kd"); a save with a bad id is
  discarded and a fresh shoe starts.
- Testers: the owner shares the live app, and the repo is public. The default name is "friend" (`DEFAULT_NAME`; the saved
  default is now `''`). Saved settings carry `v: 2`; a saved "Night" without `v` was the old default and is cleared once.
  `app/contact.ts` holds `FEEDBACK_EMAIL` (tidepool.five456@passinbox.com, the only email the app or repo should show),
  `KOFI_URL`, `SOURCE_URL` and `APP_VERSION` (from package.json). Keep other personal emails and addresses out of code and docs.
- Home's top box is `screens/Tips.tsx`: the old greeting is slide 1, then four tips (`tipsFor`, cut from eight on Nov 7
  at the owner's request): What's new (opens `#/whats-new/home`), Make it yours, Tidepool is in beta (Send feedback),
  Keep it on your phone (also says games save on the phone; left out once installed). News never goes in a tip any
  more; it goes on the What's new page. Dropped: Playing together is coming, Take your time, Made by one person,
  Saved on this phone, Getting updates (now the What's new tip and page). Slides share one grid cell so the box never changes height, and crossfade. It moves on every
  `TIP_SECONDS` (8) until touched, focused or hovered, never with Reduce motion; dots are decorative, the arrows navigate.
  "Hide tips" sets `showTips: false` (the box becomes the plain greeting); Settings' "Tips on Home" switch brings it back.
- What's new (Nov 7): `#/whats-new` (`screens/WhatsNew.tsx`, `from: 'home'` like About) lists `UPDATES` by day, each
  day a panel with its date as a tag ("November 7"). Backfilled from Nov 1. The phone keeps `tidepool.seenUpdates`
  (`latestStamp`: the newest day plus its line count); until it matches, a `.newDot` (global.css, accent ringed in
  surface) shows on Home's Settings button (its label says so) and on the Settings row, whose hint reads "New since you
  last looked · November 7" (otherwise "The latest: November 7"). Opening the page marks it seen. A fresh install sees
  the dot; blocked storage never does.
- Settings ends with a "Tidepool" section: What's new, Send feedback and About Tidepool (`LinkRow`), and Tips on Home. `#/feedback` is a
  form that opens the email app (`feedbackMailto`: kind, optional game, message, optional phone and app details shown in
  full before sending); the owner chose this over a hosted form so the app still sends nothing anywhere. `#/about` has the
  owner's story, "My view on AI" (adapted from the owner's Storybones app, first person), privacy, and a Ko-fi tip box.
  Both take `/home` (`#/about/home`) when opened from a tip, so Back returns Home instead of to Settings.

- Fishy rules: `play(state, ids)` puts cards down claimed as `due`; then `asking` goes round the other seats from the
  player's left, each `call` or `letGo`; the first call settles it (`last` records who picked up how many). A last card
  wins only once it stands. Two players get 17 cards each and `aside` holds the other 18 (all 52 made games far too long).
  Opponents decide from `viewFor(state, seat)` only (own hand, own cards in the pile, counts, the claim), and a test swaps
  the other hands to prove nothing else leaks. `PERSONALITIES` by seat: 1 bold, 2 careful, 3 steady. Call chances other
  than impossible claims are per table, shared out over the seats asked. Computer-only games: median about 22 plays with
  two players, 42 with three, 39 with four. `computerMove` acts for whichever seat is up; the screen decides who's a computer.

- Fishy screen: opponents' turns run from one effect (`computerMove` after 900ms to play, 650ms to answer; halved with
  reduce motion), paused while the menu, Rules or a call's reveal is showing. Every change goes through `apply`, which
  pops the speech bubble (`say`, 1.8s) and plays the sound for `last`. A call shows the turned cards (`reveal`), the
  verdict bubbles and eyes (happy / sleepy) after 650ms, then the whoosh at 2s; the pile count and claim stay shown
  until then. Your bubble sits at the bottom of the table. Your hand is a sideways-scrolling fan of 62px cards (30px
  overlap) with an accent bar under the rank due; a fifth lifted card shakes. `plays` in the state says whether the
  opponents can change at once. New sound `blub` for "Fishy!". When a computer's call was a sure thing (`provenFib` in
  `rules.ts`: the claim plus the cards of that rank it holds or put down make more than four), it says "I had three 7s!"
  at the verdict instead of "Ha! Caught you", and the status line names it too. The owner felt every fib got guessed;
  a simulation showed with two opponents about 80% of fibs are caught, nearly all of them sure things (the next player
  hoards the rank you're due, since it's due to them 13 plays later). Wait for testers before making the calls easier. Fishy is fourth in Home's usual order
  (under Speed). No tip may make the box taller than it is now: 241px at 412px wide, 270px at 360px wide since the waving character stays beside every tip (Dec 4, the owner asked; `Waver` sits outside the slides, 84px).
- Falling-block games: the owner saw three mockups (`design/block-games/mockups.html`, also published as an artifact) and
  chose to build all three. Pieces have no faces (the owner found them distracting). Bubble Pals rules: a `Tank` is one
  player's side; `fall` on the screen's timer, `resolve` once per chain link so each can be shown, `exchange` passes clams
  between two tanks. Both Versus tanks share a seed, so they get the same pairs. Pearls don't shift the pair sequence. The
  opponent (`ai.ts`) scores every reachable placement with `simulate` and probes chain potential by dropping one more pair
  of each kind in each column (Steady and Quick); about 5ms a choice. Computer-vs-computer games with no clock are too
  noisy to test which pace wins, so the test checks that Quick sends more clams than Gentle; speed decides real games.
- Falling-block screens share `games/falling/`: `Friend` (the faceless pieces, with `FriendDefs` for the pearl
  gradient in each svg), `Controls` (Left / Turn / Right / Drop, `data-silent`, Left and Right repeat while held, a
  keyboard click still works), `useTankGestures` (drag a column per 0.8 cell, tap to turn, flick down to drop),
  `Overlay` and `Falling.module.css` (the tank and side column are centered together in the space left). Arrow keys
  work too (up turns, down or space drops). The Bubble Pals screen keeps time in one effect that restarts only when play
  starts or stops or the phase changes, so sliding and turning never reset the fall timer. Links resolve 520ms apart;
  `fallDistances` works out how far each friend dropped (order in a column is kept) for the drop animation, which waits
  220ms for the pop. The tank shows 12 units of the hidden row so a new pair's top friend peeks in. Sounds: `land` on
  landing, `flip` on a turn, the new `pop` (`play('pop', pitch)`; pitch steps up a whole tone per link), `foundation`
  for a pearl, `win` for a new best, otherwise `boop`. Solo isn't saved mid-game; the best score is (`tidepool.bubblepals`).
- Bubble Pals Versus: Solo or Versus and the pace are chosen on the Start card or in the menu and saved (`mode`, `pace`);
  switching mode starts over at the Start card. Both tanks run on `useTankLoop`; the opponent effect picks a placement
  when its piece comes out, thinks (900 / 550 / 300ms by pace) and presses every 280 / 180 / 110ms, then drops.
  `passClams` runs whenever either tank settles. Versus speed counts playing seconds only. The side column (108px) holds
  the racer's card (happy on its chains, sleepy when it loses), its 15px-a-cell tank with its own clams-coming count, and
  the wins. A pearl's own pop sends no bonus clams (random play found pearls sending 20 at once). New sound `thunk` for
  clams dropping into your tank; `whoosh` when clams are sent either way.
- Shared by the falling-block games: `games/falling/speed.ts` (`Pace`, `soloFallMs`, `versusFallMs`; Bubble Pals' rules
  re-export them) and `games/falling/storage.ts` (`SavedFalling`, `storageFor(key)`: mode, best, tally, pace, showTally;
  used by Bubble Pals, and by Tide Swap if it keeps Versus).
- Coral Stack has Continuous and Levels, no Versus: after phase 36 the owner swapped Versus for Levels (Nov 2). The
  Versus version (sandbars sent between tanks, a computer opponent in `ai.ts` with three paces) is commit bf4defe, if
  it's ever wanted again. Coral Stack is therefore not a two-phone game; Tide Swap keeps Versus (the owner, Nov 2).
  The endless mode is labelled "Continuous" in Coral Stack only (its mode id is still `solo`; Bubble Pals keeps Solo).
  Decided with the owner: a level is won when the tank is empty, sand and coral (first built as "the last sand washes
  away"; the owner changed it after playing); a short card ("Level 3 cleared!", Next level) comes between levels; a full
  tank goes back to level 1. Levels shows no points. A two-move-lookahead bot with no clock empties every level, but the
  coral after the sand takes a median of about 30 pieces and 1 in 10 levels takes 80 to 120 (the sand itself goes in
  under 10): if the owner finds levels drag, that last stretch is why.
- Coral Stack rules (not spelled out in the plan): two hidden rows above the 15 you see (`HIDDEN`); a new piece's pivot
  starts in column 3 on the top row you see, at turn 0 (straight lies flat; bent is a corner pointing up and right); 40%
  of pieces are straight. Turning tries in place, then one column left, one right, one row up. Pieces land whole; only a
  wave makes blocks sink, and then every column packs down (`sink`). Five or more rows in one wave score 1,000 plus 500 a
  row; the chain doubling stops at ×32, as in Bubble Pals. The hidden rows are not cleared (unlike Bubble Pals): the
  game ends when the next piece doesn't fit. `Wave.washed` is the board after the rows go and before the sand sinks, for
  the screen; `Wave.sand` counts the sand that went.
- Coral Stack shapes and colors (Nov 7; a tester asked for the T, the owner asked for shapes and colors that unlock):
  `SHAPES` straight, bent, branch (the T), square, long, hook; `CORALS` a–f. `UNLOCKS` gives levels 2–8 one each, shape
  and color in turn (branch, lavender `d`, square, blue `e`, long, yellow `f`, hook), and `unlocked(level)` lists what's
  open; both modes use `level(tank)`. Weights per mode (`SHAPE_WEIGHT`): Continuous straight 4, bent 6, branch 5,
  square 3, long 3, hook 4; Levels 4, 6 and 1 for each four-block shape. With Continuous's weights in Levels, a greedy
  bot needed about four times as many pieces to empty level 2 (median 132 instead of 30) and missed 8 in 20 within 300
  pieces; with the Levels weights it clears nearly all (medians 45–86 pieces at levels 2–10, against 30–62 before).
  Level 1 deals exactly the pieces it did before. The tank now holds `next` (decided when the piece before it came out),
  so the preview never changes when a wave raises the level. Square never turns; the kicks gained two columns either
  way for the long piece. The new colors are the owner's coral A recolored in `Block.tsx` (`RECOLOR`: body, shade × 0.9,
  soft dot); `DRAWN_CORALS` keeps the art sheet to the owner's three. Continuous shouts "New shape!" / "New coral!" on
  the level-up that brings one; the Levels card says "New: the branch shape!" with a picture (`PiecePicture`).
  Two more shapes (Nov 28, the owner asked, with a photo of an S): `zigzag` (an S: two below, two above one step right)
  at level 9 and `flippedHook` (the hook with its bump on the left end) at level 10, the only levels past 8 that bring
  anything (no colors are left). Weights: Continuous zigzag 3, flipped hook 4; Levels 1 each. The zigzag turns between two
  looks only (turns 2 and 3 draw like 0 and 1, so it doesn't shift a row). Players see shapes through `SHAPE_WORDS` in
  the screen ("the flipped hook shape"), not the ids.
- Coral Stack Levels: `newTank({ seed, stage })` starts on `sandStack(seed, stage)`: column heights 1 to `sandRows(stage)`
  (3, plus one every 2 levels, at most 9), one column always that tall, a hole now and then (15%) inside a column but
  never its top or bottom block, and any full row gets a gap. `resolve` ends a level with phase `'cleared'` (event
  `cleared`) once the tank is empty (`blocksLeft`). Speed `levelsFallMs`: 800ms, ×0.92 a level (gentler than Solo's 0.9,
  since the sand grows too), never under 150. Saved (`tidepool.coralstack`, its own format now): mode `solo` / `levels`,
  the best Solo score, and `bestLevel`, the highest level reached (set when Next level starts it). A save from the
  Versus days opens on Solo and keeps its best score.
- Shared falling-block screen parts (phase 36), in `games/falling/`: `TankSvg` (generic tank drawing: `shape`
  {cols, rows, hidden}, a `draw` function per cell, the piece, ghost, drop animation, and `children` for each game's own
  effects; a negative drop rises, for sandbars), `useTankLoop` (takes the game's `fall` and `resolve`), `fallDistances`
  and `riseDistances`, `Incoming` ("3 clams coming", given `words` and an `icon`), `RacerFace` / `GreeterFace`,
  `ModePicker`, `usePlayKeys` / `usePauseWhenHidden`, `PACE_NAMES`. Bubble Pals' `Tank.tsx` is now `PalsTank` on top of
  `TankSvg`. Solo no longer says "N clams for the octopus" or whooshes when a chain would have sent some (a bug in both).
- Coral Stack screen: built like Bubble Pals (same top bar, menu, cards and controls; no opponent). Blocks fill
  their cell (`Block.tsx`, the mockup's `block`, colors × 0.9 for the shade). A wave shows a pale band with a blue wave
  line sweeping across (`CoralTank` children) while the row's blocks slip away; the sand sinks 260ms later. Shouts:
  "Wave!", "Two rows!", "Chain ×2!", "All clear!"; the status line says "The sand is gone! Now wash away the coral".
  New sound `wave` (a soft wash with a plip that steps up a whole tone per link); `foundation` when the tank empties,
  `win` with the level card. Side column: Next, then Rows, Score, Best (Continuous) or Level, Left (all blocks), Best
  level (Levels); the Next card keeps its height for either shape.
  Each level's sand rises in from the bottom when it starts (`riseDistances`). Start in Levels always begins at level 1
  (the menu says "Start over from level 1"); the end card says "Your best yet!" when the run beat the saved best level.
- Coral Stack lock delay (Dec 8, testers said later levels felt laggy): measured in Chromium at 6× CPU throttling, level
  16 ran like level 1 (about 55 frames a second, input on screen in about 35ms, no long tasks, paint time per second the
  same), so it wasn't the phone slowing down. The cause was the lock: a piece locked on its next fall step after touching
  down, 800ms at level 1 but 219–233ms at level 16, and sliding onto a ledge just before a step locked it at once (only
  one slide got in). Now `useTankLoop` takes an optional `lock` ({ `resting`, `lockMs` }): while the piece sits on
  something its next step waits `max(fall step, LOCK_MS)` (500ms), and the screen's `restartKey` (`rest<dealt>:<count>`
  / `air<dealt>`) restarts the wait on landing and on every slide or turn while resting, up to `MAX_LOCK_RESETS` (15) a
  piece (`lockResets`, counted in `press`). A drop still locks at once. At level 16 a piece now locks 500ms after
  touchdown, and six slides kept it 1.8s. Bubble Pals and Tide Swap don't pass `lock` and are unchanged. Not changed,
  if it still feels off: the piece steps a row at a time with a 70ms glide (choppy at about 230ms a row), and waves
  pause play 520ms a link whatever the speed (`LINK_MS`).
- Coral Stack past the old top speed (Dec 10, players said it stopped getting faster around level 30 and felt too
  easy): 150ms a row was the floor, reached at level 17 in Continuous and 22 in Levels, and nothing changed after (the
  sand stops growing at level 13; nothing changes at level 40, where players felt a jump). Now `continuousFallMs` (its
  own; Bubble Pals keeps the shared `soloFallMs`) and `levelsFallMs` are as before up to 150ms, then 6% quicker a level
  to `FASTEST_MS` (60ms) at level 32 / 37; and `lockMsFor(level)` keeps the 500ms lock delay to level 30, then
  shortens it to 250ms at level 50. Bubble Pals (150ms from level 17) and Tide Swap (120ms from about 25) still top
  out; the owner left them as they are unless players ask.
- Tide Swap rules (decided in phase 37; the plan left these open): stacks are arrays per column, bottom first, and
  falling things have a slot `y` (0 the floor; a drop starts at `SPAWN_Y` = 8, just above the tank). Each beat (`fall`)
  everything falling moves down a slot, and whatever already rests on its stack lands: so a thing sits on top for one
  beat before it lands, which leaves a moment to swap it away. A swap trades two whole columns: each stack, and anything
  falling that has come down inside its column (below the top of the stack it would meet coming the other way) moves
  with it; anything higher stays in its lane over the stack swapped in. (First built as "lifted onto the stack swapped
  in"; the owner asked for the whole column to move.) Everything in a drop falls at the same height, so a swap never
  puts two falling things in one lane (a test swaps at random to check). The opponent scores orders by tapping through
  `swap` for the same reason. On the board a moved friend slides sideways in 150ms, like its stack. A drop is 1 friend (40%) or 2 (60%) in
  different columns; each is a clam shell half 16% of the time in Versus (half bottoms, half tops), and in Solo 12.5%
  tops and 4% bottoms (`SHELLS`; Solo levels bring their own bottoms). The next drop comes once the
  whole drop has landed (`resolve`). A friend on its twin, or a pebble on a pebble, both leave; a bottom half on a
  bottom half both wash away (Nov 7, the owner's call; it was "just stacks" before), with no points, no pearl and no
  match counted (so no pebbles for two in a drop). A top half closes down to the nearest bottom half below it (everything between leaves,
  pebbles too), or melts if there's none. The game ends when something would stack onto a full column (8); a match, a
  clam or a melt there is fine. Points: 20 a match (pebbles 0), a clam 50 + 40 per friend inside. Pebbles: a clam sends max(1, friends inside), two friend matches
  in one drop send 1, at most 8 a drop; they cancel waiting pebbles first; waiting pebbles join your next drop in the
  columns it leaves free (the rest keep waiting). Speeds per slot (a drop takes 9 beats to reach an empty floor): Solo
  520ms ×0.94 a level (at least 120); Versus 560 / 420 / 300ms by pace, ×0.9 every 45 seconds (at least 110).
- Tide Swap Solo is a run of levels (decided with the owner, who wanted a way to win, not just survive): a level
  starts with `pearlsFor(stage)` bottom shells (4 on level 1, one in each column; one more each level up to 12, each
  extra one over a random friend on top of the shortest column, `startStacks`) and is won once that many pearls are made
  (any clam counts; `pearls` in the tank), checked in `resolve` after the drop lands (phase `'cleared'`). A bottom shell
  only leaves by being closed or by meeting another bottom half (below), so a level stays winnable, though shells
  washed away that way must be made up from the 4% that fall. A short card ("Level 3 cleared!", Next level) leads to
  the next, a little faster (×0.94 a level), keeping the run's score. The tide goes out when a level is won (Nov 7,
  the owner's call: winning with pieces left felt wrong, and requiring an empty board was measured at about five times
  as many drops, up to 700 more, since you can't choose what falls): `resolve` empties the columns, `last` is
  `{ kind: 'cleared', left, bonus, washed }`, and `tidyBonus(left)` is added to the score: 500 ("Spotless!") for none
  left, else 300 less 50 a piece (nothing from 6; at the win a Quick bot has a median of 2 to 4 left). The screen washes
  `washed` out as `wash` effects (sinking and fading, lowest first, 60ms a column and 45ms a slot apart; `WASH_MS`),
  plays `wave` (or `foundation` when spotless), and shows the card after `CLEARED_MS`, with the bonus as its big line.
  The tide itself (Nov 7, the owner found the plain wash boring): `Tide.tsx` over the board (z-index 2, under the
  shout), water rising from below to just over the tallest leftover stack (at least a third of the way), its crest
  rolling sideways, at the top at 38–46% of `TIDE_MS` (1.5s), then back down; the `wash` effects start at
  `TIDE_TURN_MS` (650ms) so the pieces go down with it, and foam is left at the peak to fade. None with Reduce motion.
  The crest, foam and water color are stand-ins in `art/WaterLife.tsx` (`TideCrest`, `TideFoam`, `TIDE_WATER`), in file
  12 of the art export for the owner to redraw; the crest tile is shown 64 × 32 and must repeat sideways. An overflow ends the run; Play again starts at
  level 1. Saved: `bestLevel` alongside the shared falling fields (`tideswap/storage.ts`). With no clock a strong
  computer finishes level 1 in about 20 drops and level 12 in about 60, and a careless one nearly as often, so speed
  is what makes later levels hard. Ideas considered first: clearing the whole field (rarely possible: each drop adds
  friends) and clearing ringed starting friends; the owner chose the pearls.
- Tide Swap bottom pairs (Nov 7): the opponent scores two bottom halves meeting at -0.5 × its clam weight, so it keeps
  them apart unless pressed. At 0 it threw its shells away: a quarter fewer pebbles sent, and Solo levels' worst cases
  (Quick bot, no clock) grew from 77 to 122 drops at level 8; with the penalty both are back to before. Without the
  clog of stacked bottoms, Gentle with no clock now lasts nearly 1,000 drops too, so the pace tests add a pebble every
  third drop (Quick about 900 drops, Gentle about 150). A player who washes the level's bottoms away waits for new ones.
- Tide Swap opponent (`ai.ts`): scores all 24 orders of the four stacks for the drop that's falling (matches, clams and
  friends inside, melts, covering a friend, height, the number of different friends on top, and a cost per tap), then
  taps the neighbor swaps that get there (`swapsFor`, a bubble sort). Gentle cares little about clams, avoids taps and
  picks among the top six 65% of the time. With no clock, Quick lasts 1,000 drops in most games and Gentle about 200 to
  600; per drop they send about the same (most pebbles come from two matches in a drop), so tap speed on the screen is
  what should separate the paces. Storage uses the shared falling format (`tidepool.tideswap`).
- Tide Swap screen: the board (`Board.tsx`) is HTML, not svg: four column backgrounds, each stack in its own layer
  keyed by an identity (`ids`, permuted on every swap event) so a swapped stack slides (150ms), falling friends gliding a
  slot per beat (a linear transition as long as the beat), and leaving effects per landing (`effectFor`: twins hop up
  and fade, a clam's contents slide to its middle and a pearl shines there, a melting top squashes). Slots and columns
  size separately (`fitGeometry`: neither more than a third bigger than the other), so Versus columns are taller than
  wide. Pieces carry `data-item` (and falling ones `data-col` / `data-y`) so a Playwright bot can read the board and play
  with `chooseSwaps`. No Controls row: three round swap buttons centered under the gaps (`data-silent`, `flip` sound),
  keys 1 to 3. Dragging a column sideways swaps it with its neighbor once the finger passes half a column: one swap per
  drag, like a button (the owner's request; lift and drag again for another; 10px sideways starts a drag, but not when
  the finger is going mostly down). A flick down on the columns (or Space / Down arrow) drops, like Bubble Pals and Coral
  Stack (same `FLICK_PX` and `isDownward` from `useTankGestures`): the drop glides down at 50ms a slot and lands, and the
  next drop falls at the usual speed; `useTankLoop`'s `restartKey` restarts the timer. (It was hold to hurry until Nov 7;
  the owner asked for one drop gesture across the games.)
  A row of Next boxes sits over the lanes (`NextRow`, `preview`): what the next drop brings into each lane, a dashed
  empty box where nothing comes (the owner asked for it). Pebbles aren't previewed there; they have their own row. Solo shows Score and "Pearls 2 of 4" above the columns and the level in the tag; Versus has the shared side column
  (racer, `MiniBoard` at 20px a slot with its pebbles-coming count, wins) and "N pebbles coming" over your columns. The
  racer thinks 1100 / 650 / 350ms when a drop comes and taps every 450 / 300 / 170ms. Sounds: `land` (`thunk` for a
  pebble), `pop` for twins (higher for two pairs, lower for pebbles), `foundation` for a clam, `invalid` for a melt,
  `flip` for a swap, `whoosh` when pebbles are sent. Clam shell halves are `Friend` kinds `shellBottom` / `shellTop`.
- Checkers and chess dropped (Dec 7, the owner's call): checkers (built, phases 40–41) and chess (planned, with the
  statue pieces of art file 11) were taken out of the app, the art export and PLAN.md, to be replaced by Go. Everything
  they had is in commit 3159cbb (`src/games/checkers/`, `art/ChessStatue.tsx`, `art/KingCrown.tsx`,
  `design/chess-checkers/`, `design/chess-statues/`, `11-chess-pieces.svg`) if it's ever wanted again. Old phones may
  still hold a `tidepool.checkers` save; nothing reads it.
- Go rules (phase 40, Dec 7): seat 0 you (cream), seat 1 the other side (ink); `starter` plays first (Go's Black) and
  alternates by game (`nextGame`); the rules never ask who is a computer. Board `(Seat | null)[]`, row by row, `size`
  9 (`SIZE`; any size works). `placeStone` / `tryPlay` / `play` take stones, refuse `'taken'`, `'suicide'` (unless it
  takes something) and `'ko'` (the move would bring back `previous`, the board before the last move; a pass sets
  `previous` to the board, so a pass counts as the move elsewhere). Two passes in a row go to phase `'marking'` with
  `dead` set by `guessDead`; `toggleDead` flips a whole chain, `resume` goes back to play, `finish` scores (area: stones
  left plus empty regions touching one side only, `score().owner` per point for drawing it), `resign(state, seat)`.
  KOMI is 7.5 (a half point, so no ties). `stonesInAtari` is the danger hint. `guessDead` runs 400 random playouts
  (`fastBoard.ts`: a mutable board with the simple ko point, no own-eye filling, `ownership` averaged with half the
  playouts started by each side) seeded from the position, so it's steady; a chain is dead when its points lean to the
  other side by more than 0.3. It takes 15–30ms here and gets two eyes, one eye, a two-point eye and cut-off corner
  stones right (tested). A test plays random games on both boards and checks they agree move for move; the computer
  (phase 41) is to use `FastBoard` and `toFast` (which carries a just-taken ko). Saved as `tidepool.go` (boards as
  `.`/`x`/`o`, `previous` kept so a ko survives a restart; a finished game's score is worked out again on load), with
  `level` ('easy' | 'medium' | 'hard', in `storage.ts` for now), `opponent`, `dangerHint` (default on), `showTally`.
- Go computer (phase 41, Dec 7): `ai.ts` is Monte Carlo tree search with RAVE on `FastBoard`: priors as pretend RAVE
  results (first line poor, early second line poor, taking a chain good, self-atari poor), playouts that answer the last
  move 90% of the time (take a chain it left in atari, rescue one of their own) and otherwise play a random legal move
  that isn't into their own eye or a self-atari of two or more stones (`selfAtari`). A playout's reward is 0.8 for the
  win plus 0.2 for the margin (tanh over 15 points): with wins alone it played slack moves once ahead, even ignoring a
  four-stone capture. `LEVELS`: Easy 300 playouts / 300ms, wanders 35% among its top 5 visited at least 35% as much as
  the best (`WANDER_FLOOR`; without the floor it threw away captures); Medium 1,500 / 700ms, wanders 10% among 3; Hard
  6,000 / 1,200ms. About 6,000 playouts a second here, so a phone likely gives Hard 2,000–3,000. Passing: when the other
  side has just passed and it wins as the board stands (`winningAsItStands`, the same dead-stone guess), or when no
  move it found is useful (`isUseful`: a point the playouts don't give to one side 80% of the time, or next to a chain
  with two or fewer liberties). It never resigns. At phone-like budgets Medium beat Easy 5 of 6 and Hard beat Medium 5
  of 6; games run about 80 moves including the endgame. Weak programs kill whole groups, so margins are often huge
  (a wiped-out side scores 0), and they can crawl along the first line; 3×3 playout patterns would be the next
  strength step if Hard feels weak. `computer.ts` (`makeComputer`: `think` answers only the newest question, `stop`)
  runs `computerWorker.ts`, or the main thread where there are no workers.
- Go screen (phase 42, Dec 8): the owner chose look C of the mockup, the pond board: `Board.tsx` (`GoBoard`) draws
  `POND_LOOK[pondFor(palette, mode)]` water inside a rim of the pond's edge-stone colors, lines and star points in its
  `mark` color, stones as in the mockup (`STONE`: cream #FFFBF2 / ink #24323B; in dark mode the ink stone gets a pale
  rim #6F8590 so it shows on dark water). `pointAt` turns a tap into the nearest point (the screen listens on the board's
  wrapper), `pointName` gives Go names (A–J without I, rows from the bottom) for screen readers. Tap once for the
  see-through stone, the same point again to place it, elsewhere to move it; an illegal point (`whyIllegal`) plays
  `invalid`, shakes the see-through stone for 450ms and the status says why (a stone already there just says so). Arrow
  keys move the stone and Enter places it. The computer (`makeComputer`, made once per screen) is asked on its turn and
  shows "thinking" at least 550ms (half with Reduce motion); the menu and Rules hold it, and it asks again after. Passes
  show in the status from the state ("The octopus passed. Pass too to end the game, or keep playing"), so they survive
  a restart. Marking: faint stones, the count's squares, a live "You 34 · Octopus 52½" line, Keep playing / Done; any tap
  on a group toggles it, in both modes. The end card has See the board (the counted board stays, with New game) and
  Play again. Friend mode calls the sides Cream and Ink and shows the deck's `second` character for ink. New sound
  `stone` (a short click and knock); captures add `pop`, a whole tone higher per stone up to seven. Go is last on Home,
  icon `GoIcon`.
- Game order on Home (Dec 8, the owner asked; arrows only, no favourite star, which would only repeat "move to top"):
  `app/gameOrder.ts` (`DEFAULT_ORDER`: Pond Hop first, as Tidepool's own game, then Solitaire, Speed, Fishy, Tide Pairs,
  Blackjack, Dominoes, Bubble Pals, Coral Stack, Tide Swap, Go). `GAMES` in the registry keeps its old order on purpose:
  the art sheet lays out the game icons (file 07) in that order, so reordering it would shift the export's frames. Home's
  Arrange button (beside the count) turns each row into its name and three 44px buttons (Move to top, up, down; the
  tile shrinks to 48px so one-word names fit at 360px), with Reset to the usual order (only once changed) and Done;
  focus stays on the pressed button, or moves to the other arrow at an end, and a hidden status line says "Go moved to
  1 of 11". Saved as `tidepool.gameOrder` (ids); `arrange` drops ids that are gone and slots a game the saved order
  lacks in after its usual neighbor, so a new game appears where it would by default. Add new games to `DEFAULT_ORDER`
  (a test checks it names every game).
- Falling-block buttons (Dec 8, the owner asked, for Coral Stack and Bubble Pals both): 80px tall (were 64), 32px icons,
  labels at the body size. On tall phones the tanks are limited by width, so they don't shrink.
- Racing on two phones (Dec 8, phase 48; PLAN.md "Racing on two phones"): no referee: each phone runs its own tank and
  `together/race.ts` (`step(state, event)` → state, messages out, pebbles arrived) carries the rest: the host's pace
  and seed (`go`), Ready on both (`ready`, per round), the 3-2-1 (`counting`, `COUNT_MS` 700 in `useRace`), pebbles as
  running totals per round (`pebbles`), pauses (`pause` / `resume`, `away` when the app went to the background), who
  filled up (the guest sends `lost`, the host decides and sends `result`), `bye`, and on a new session after a lost
  link `relinked` re-sends what the friend may have missed (`go` again for the same round changes nothing). Tank
  pictures go outside it as `{ t: 'snap', round, secs, snap }`, the host's `secs` setting the guest's speed.
  `session.ts`: `openSession` swaps a hello (`PROTOCOL`, game id and title, name, deck) and refuses another game or
  version; a link `disconnected` for 4s, `failed`, `closed` or a closed channel is lost. `Connect.tsx` (lazy) asks
  for a name if there's none, then the QR swap; `again` keeps each phone's role. Bubble Pals: Play with a friend on
  the Start card (it covers the menu) and in the menu; with a friend the screen is in Versus with the friend's racer
  in their own deck (`DeckCreature` / `RacerFace` take `deck`), the opponent loop and AI off, pebbles sent with
  `send`, the friend's tally kept only in the race. Tests: `race.test.ts` wires two machines together (with a cut);
  the screens were tried with two Playwright pages (`--use-fake-ui-for-media-stream`, codes passed with the
  `tidepool-code` event, `pc.close()` to drop the link).
- Tide Swap on two phones (phase 49) and the shared race screen parts: `games/falling/useFriendGame.ts` holds the
  session, the connect sheet's state, `useRace`, the menu pausing both phones, `leave`, `resume` (closing the menu or
  How to play) and `card(showEnd)` (which friend card shows); `FriendCards.tsx` draws the 3-2-1, the lobby (host's
  pace, Ready), paused, end (Play again), lost (Connect again), left cards and the lazy `Connect`, ids
  `<gameId>-friend-lobby` etc. Each screen gives `onGo` / `onStart` / `onLeft` / `onSnapshot` / `onPebbles` and its
  own words. Bubble Pals was moved onto them. Tide Swap's picture is `{ stacks, incoming, busy }` (`MiniBoard` draws
  only stacks); with a friend its opponent loop and AI are off, as in Bubble Pals.
- Tide Swap with a friend as a race to clear, best of three (Dec 12; PLAN.md "Racing on two phones", last bullet):
  `newTank({ seed, race: true })` starts on `raceStacks(seed)` (8 friends, 2 a column, no twin on twin); `resolve`
  ends a race tank with phase `'cleared'` once `isClear` (no friend or shell; pebbles don't count, the tide takes
  them, `last.left` counts them). The screen's `cleared` is Solo's only (`!rs`); `raceCleared` sends the race
  `cleared`. `race.ts`: `bestOf` (`newRace(role, pace, bestOf)`, `useRace` / `useFriendGame` option; Tide Swap 3,
  Bubble Pals 1), `wins` (rounds this match; reset when a match is over and a round begins), `tally` now counts
  matches (the same as rounds with `bestOf` 1), `how` ('filled' | 'cleared') on the state and the `result` message,
  `waiting` is false | How, a `won` message from the guest; `toWin`, `matchOver`, `roundOfMatch`. `FriendCards` takes
  `clearedYours` / `clearedTheirs` and words a match's end card. `PROTOCOL` is 2, so phones on the old version are
  told to update. Versus against the computer is unchanged.
- Online play (Dec 11, phase 50; PLAN.md "Playing online with room codes"): `worker/` is a Cloudflare Worker
  (`wrangler.jsonc`, `src/index.ts`, rules in `src/rules.ts` with tests run by the root vitest) with one SQLite-backed
  Durable Object per room using WebSocket hibernation; each line's attachment holds `{ id, sent, game, v, size }` (host 0,
  friends 1–3), nothing is written but the 10-minute closing alarm, observability is off. Endpoints: `/rooms/new?game&v&size
  [&want]` (host; `want` asks for the last room's code, so Connect again needs no typing), `/rooms/<code>?game&v` (friend;
  refused with `noRoom` / `full` / `otherGame` (with the game id) / `version` over the socket), `/ice` (STUN, or TURN
  credentials from Cloudflare when the `TURN_KEY_ID` / `TURN_KEY_API_TOKEN` Worker secrets exist; port 53 dropped).
  Origins allowed: dnpart.github.io and localhost. `.github/workflows/rooms.yml` deploys on changes to `worker/` with the
  repository secrets `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` and sets the TURN secrets if those repository
  secrets exist. This cloud session's network can't reach workers.dev; test with `cd worker && npx wrangler dev --port
  8787` and a build made with `VITE_ROOM_SERVICE=http://localhost:8787`. App: `together/rooms.ts` (`ROOM_SERVICE`,
  `iceServers`, `makeRoom` / `joinRoom` lines, `normalizeCode`, `joinLink`, `rememberJoin` / `takeJoin`), `link.ts`
  gained `offer` / `answer` / `accept` with ICE servers (nearby still passes none), `Session.room`. Connect's first step
  is now online (Make a room / Join a room, "Together with no internet? Scan codes instead" leads to the old QR steps);
  the host sends the offer through the room when a friend joins, the friend answers, then the hello goes over WebRTC as
  before and the room line closes. Connect again online: the host asks for the same code and the friend's phone retries
  it every 1.5s for 90s ("Waiting for Night to tap Connect again…"). The share link `#/play/<game>/join/<code>` is read in
  `router.ts` (`current`), which hands the code to `rememberJoin` and puts the plain game address back;
  `useFriendGame({ gameId })` opens the sheet on it. About's privacy part says what the room service sees.
- Pond Hop with friends (Dec 11, phase 51; PLAN.md "Pond Hop for up to four phones"): the host referees.
  `together/table.ts` is the protocol (made generic for Fishy the same day; it was in `games/pondhop/`): the host sends
  each phone `{ t: 'table', you, info, view }` after every change (`info`: `seats`, a person or null for a computer by
  seat; `started`; `paused`; `lost`; `stamp`, the move count, so friends' phones play each move's sounds and status
  note once); `view` is the game's own (`readView` checks it). Pond Hop's (`games/pondhop/table.ts`) is
  `{ game, tumbling }`, `game` the saved-game string (`encodeGame`, read back with `deserialize`). Friends' phones send
  `hi` (after Connect again: the seat they had, `rejoinSeat`), `act` with the game's ask (Pond Hop: `roll`, `move`;
  `readAsk`), `pause` / `resume`, `bye`. `together/useTable.ts` (`useTable<View, Ask>`) runs both sides: the host keeps a Session per seat, the
  lobby (people first in join order, then computers; a friend leaving the lobby moves the rest up), pausers (first one
  shown), lost seats and `playOn` / `toComputer`; `onSeats` gives the screen a fresh game in the lobby. The screen's
  computer effect runs for `seats[s] === null`, its one-or-no-move effect for every person (so a friend's single move
  plays itself on the host), and a friend's phone runs neither, only showing what comes. Seats: host 0, friends 1–3,
  so marble colors are the same on every phone; `Board`'s `seat` turns it (`boardTurn`) so each phone's corner is at the
  bottom left, marbles turned back so their shine stays put. A friend's character is `SeatCharacter seat deck` in
  their own deck, with their name shown. Connect's `table` prop (`seats`, `expect`, `onDone`): the host's room takes
  several friends (`tableRoomEvent`: a link per room id, handed over as each opens; a friend closing their room line
  after it opens is ignored), Everyone's in or a full room ends it; a friend's phone and nearby connect one and call
  `onDone`. The game with friends isn't saved; leaving reloads the saved computer game. Test: three Playwright pages
  (`--use-fake-ui-for-media-stream`, pc.close() to drop a link) against `wrangler dev` and a build with
  `VITE_ROOM_SERVICE=http://localhost:8787`.
- Fishy with friends (Dec 11, phase 39 for up to four phones; PLAN.md "Fishy for up to four phones"): on the shared
  table (`useTable`, `TableCards` with `gameId` 'fishy', ids `fishy-lobby` etc.). `games/fishy/table.ts`: `sendView(game,
  seat, knew)` sends a seat only its own hand (`h`), everyone's counts, the pile as `[seat, count, rank]`, the set-aside
  count, the phase fields, the last event (a call's turned-over cards are public) and `knew` (a computer caller's sure
  thing, from `knewRef` set in `apply`); `readView` rebuilds a `FishyState` with face-down stand-ins (`UNSEEN`) for
  every card it can't see, checking that everything adds up to 52, so the screen draws it unchanged (never run the rules
  on it). A test plays a computer game and checks no seat's view holds any other card id. Asks: `play` (ids), `call`,
  `letGo`; the host checks it's that seat's turn or question. Friends' phones play the bubbles, sounds and reveal from
  `effectsOf` when the stamp changes; verdict lines are said by everyone but you. The opponents strip goes round the
  table from your left (`others`). Computers run on the host only; the game waits for a person however long.
  Tested: three phones to the end card, Play again, pausing, a lost link and Play on, axe clean; not Connect again (the
  same shared code as Pond Hop, where it was).
- Go on two phones (Dec 11; PLAN.md "Go on two phones"): `useTable` with `maxSeats: 2` (the table, `computerChoices`
  and `seatsFor` take a max; the lobby hides Computer players when there's no choice; Connect words a two-seat table
  like a race, `many` in Connect). The lost card offers Stop playing instead of Play on when fewer than two people would
  be left (true in every game). `games/go/table.ts`: the view is the saved-game string plus `d`, the seats that tapped
  Done; asks `play` / `pass` / `resign` / `toggle` / `resume` / `done`. The screen's `perform(seat, ask)` does every
  ask on the host or alone (`act` sends it from the friend's phone); `done` needs both seats (`doneBy`), and a toggle
  or Keep playing clears it. `me` is 1 on the friend's phone; the player cards show you first, the friend as seat 1's
  character in their deck. `resultKey` tells ends apart, since the friend's phone reads a new result object every
  message. The host now takes a friend's ask while the table is paused (a friend resigning from their menu asks with it
  open); friends' phones block moves while paused themselves. Tested: a game to the count with both tapping Done, Play
  again, a resign from the menu, pausing, a lost link and Connect again, axe clean.
- Dominoes with friends (Dec 11; PLAN.md "Dominoes for up to three phones"): `useTable` with `maxSeats: 3`.
  `games/dominoes/table.ts`: `sendView(game, seat, happened)` sends a seat its own tiles (`h`), the counts (`n`), the
  boneyard count (`b`), the table, turn, `drawn`, `last`, result, tally, mode, scores, and `e` (`happened`: 'draw' or
  'turn', so friends' phones play a draw's flip or a turn's sounds and note once per stamp); `readView` rebuilds a
  `DominoesState` with stand-in tiles (`UNSEEN` 0|1, the lowest tile for `opening`, so `legalPlays` and `mustDraw` on
  the phone whose turn it is come out as on the host; a test checks). Asks `play` (tile id and end), `draw` (one tile),
  `pass`. The screen's `perform(seat, ask)` / `act` / `apply(next, happened)` / `effectsOf` replace the old direct
  `setGame`s, solo too: a person's draws flip one at a time, a computer's come with its turn. The end card is told
  apart by `resultKey` (result, tally, scores). The host's `mode` picks Draw or All Fives for the table; guests' menus
  have no Game or Opponents. The "Start here" spot's label is now "Start here: play the first tile" (axe flagged the
  old one, which didn't contain its visible words). Tested: three phones to the end card, Next round, a lost link and
  Play on; two phones and a computer in All Fives over two rounds (scores carried), a pause; solo rounds and reload;
  axe clean.
- Speed with a friend (Dec 11; PLAN.md "Which games, and in what order", Speed): `useTable` with `maxSeats: 2`; the
  host's phone runs the race, the friend is the rules' `'octo'` side. `games/speed/table.ts`: `sendView(game, seat,
  extras)` sends a seat its own hand, the other hand as booleans, draw and side piles as counts, each center pile's
  top two cards, the winner, and `extras` (`count`, the 3-2-1; `flipping`, `flips`; `arrivals`; `plays` per seat;
  `answers`, the host's last eight [ask number, counted] for the friend; `again`), all turned to the seat's side;
  `readView` rebuilds a `SpeedState` with stand-ins. Asks: `play` (`n`, card id, pile) and `again`. The friend's phone
  shows its plays at once (`shownAhead` over `pending`: the card on the pile, its slot empty until the host's view
  refills it) and shakes a card back when its answer is false (or after 3s with none). The host counts 3-2-1
  (`COUNT_MS` 700) whenever the table frees up (start, after any pause or menu, after Connect again); the friend's
  plays only count while the host is racing. `menuOrRules` is the menu or Pause, so either pauses both. Play again
  needs both. The octopus and its pace are off with a friend (the tag reads "With a friend"); the stalemate flip runs
  on the host only. Tested: two races to the end, a pause from the friend's menu with the count after, Play again from
  both, a lost link and Connect again mid-race (counted in again); solo against the octopus; axe clean.
- Fishy with hands of five (five cards showing, the rest face down) was built and then undone at the owner's request
  (commit c68ecf1 has it, if it's ever wanted again). The rules are back to seeing your whole hand, with 18 cards set
  aside in two-player games.

## Game ideas the owner turned down

Golf, Pyramid, TriPeaks, FreeCell, Crazy Eights, Drift (a no-goal toy) and a manta breathing guide were offered
and declined; Spider, War and Go Fish were advised against. Checkers and chess were dropped (above). Don't re-pitch them unless asked.

## Open decisions from PLAN.md (still at defaults)

Card backs follow the palette and deck (no picker); the Speed opponent is the deck's (octopus or Diamonds fox);
Solitaire moves and time are off by default but available in the game menu.
Decided: the Blackjack dealer is the King manta (theme `manta` color, king crown), or the King owl with Fox + Owl; it bobs instead of waving.
Decided: Jacks wear a bow tie in their suit symbol color (`Creature` `bowtie` prop, set in `Card.tsx` creatureFor).
