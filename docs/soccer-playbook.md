# Soccer playbook

The homepage's Soccer menu opens `/soccer`. The playbook uses HTML, CSS, native JavaScript, and Canvas; it does not require Livewire, a database, or a paid component package. Its sidebar, cards, and controls take visual cues from Flux UI while keeping the existing site's light/dark theme.

## Add a tactic

Add an entry to `public/soccer/tactics.json`. Use the first entry as the data example, keeping its field structure and giving the new entry a unique lowercase hyphenated `id`. Titles, summaries, coaching cues, tags, and stage descriptions must be English.

- `tracks`: player positions as `[seconds, x, y]`. The field runs from x=0 to x=100 and y=0 to y=64. Attack toward increasing x. Team 0 is our team; team 1 is the opposition. Include both goalkeepers.
- `passes`: straight ball movements with start/end times `s`/`e` and positions `a`/`b`.
- `possessions`: intervals between passes, referencing a zero-based player index in `tracks`. Cover every gap before the final shot. The ball follows that player's position.
- `trails`: movement paths with display `start`/`end` times and `points`.
- `stages`: timestamps, short titles, and explanations for the live caption and full sequence.
- `phases`: a compact set of timestamped phase buttons.
- `markings`: timed marker assignments with `start`, `end`, `defender`, and `attacker` track indices. Show changes of responsibility when a defender leaves their player to press.
- `scan`: an optional timed sight line between two player indices.

The library, category options, count, preview, and selected-tactic detail are generated from this catalog. Copy link uses `/soccer/playbook#<id>`. This dedicated sharing page has its own canonical and Open Graph URL so messaging services do not reuse the older `/soccer` preview. It serves the full player without redirecting and is marked noindex to keep search focused on `/soccer`. No navigation or player code changes are needed when adding an entry.

## Verify and publish

Run `bun run test:soccer`, `bun run build`, and `php scripts/export-ssg.php`. The exporter renders the page and copies all files in `public/soccer/` into `dist/soccer/`. The existing main-branch GitHub Actions workflow deploys the static site to Cloudflare Pages.

The timeline tests check catalog structure, ball continuity, immediate one-touch release, and moving-pass clearance at mobile and desktop sizes. Also inspect new tactics in the browser: automated clearance checks do not establish that every defensive response is tactically realistic.

Design references: https://fluxui.dev/layouts/sidebar and https://fluxui.dev/components/card.
