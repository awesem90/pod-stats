# The Pod Times

The newspaper of our Magic: The Gathering Commander pod, in English. It's a plain static site (HTML, CSS and JS, with no build step), set like an old broadsheet. All game data comes from a BG Stats export.

Live: https://awesem90.github.io/pod-stats/

## Updating the data

1. In BG Stats, export your data (`BGStatsExport.json`).
2. Run the importer:
   ```
   powershell -ExecutionPolicy Bypass -File tools\import-bgstats.ps1 -Export "C:\Users\sem_m\Downloads\BGStatsExport.json"
   ```
3. Commit and push `data/pod.json`. GitHub Pages republishes in about a minute.

The importer:
- keeps only *Magic: The Gathering* plays that have commanders, so Draft games are skipped;
- reads each player's commander from the BG Stats "role" field, splitting partners on `&` and backgrounds on `with`;
- takes the winner(s), start player, rounds, duration and location;
- takes **Card of the Match** from a `Cotm: <card>` line in the play comments. Other comments are private notes and are **not** published;
- looks up every card once on Scryfall (art, colour identity, card image) and stores the results in `data/pod.json`. Earlier lookups are reused, so the site makes no API calls at runtime;
- on every run, looks up each commander's type line, mana value, EDHREC rank and cheapest paper price in euros (Scryfall `prefer:eur-low`), for the Hipster index, the price tag on player pages and the mana value chart and creature types on Tidbits;
- marks Universes Beyond cards (`ub`): a card counts as UB only when every paper printing of it is UB (Scryfall `is:ub`), so Magic cards reprinted in UB products, like Living Death, do not count.

## Articles

The front page opens with the written reports from `data/articles.json`, newest on top: the newest is the full-width top story, and the next ones sit in columns below it (`frontPageArticles` in `js/config.js` sets how many). Order goes by `date` and `time`; on a tie, the entry added later wins. To publish one, add an entry like this anywhere in the list:

```json
{
  "id": "2026-10-08-marchesa",
  "date": "2026-10-08",
  "time": "21:10",
  "kicker": "Game report",
  "headline": "Marchesa Shows No Mercy in Bracket 4 Brawl",
  "deck": "The subheadline.",
  "byline": "By our correspondent",
  "image": "assets/articles/2026-10-08-marchesa.jpg",
  "caption": "Photo caption.",
  "body": ["A paragraph. *Card names* in asterisks become italics.", { "quote": "A pull quote." }, { "flavor": "In-world flavour text.", "source": "Sokka, Tenacious Tactician" }, { "verse": ["A poem stanza,", "one line per entry."] }, { "image": "assets/articles/second-picture.jpg", "caption": "A second picture, between the paragraphs.", "imageFit": "full" }],
  "numbers": [["Board wipes survived", "1"]]
}
```

Put the image in `assets/articles/`, or use a Scryfall art URL. Any size works: the site crops it to the column and prints it in halftone. Optional fields: `imageFit: "full"` (show the whole picture uncropped and in colour, e.g. a comic), `imageFocus` (a CSS position such as `"center 18%"`, to keep a face in the crop) and `credit` (e.g. `"Illustration: Robin Har / Scryfall"`). More pictures go in `body` as `{ "image": …, "caption": … }` items, which take the same optional fields.

## Files

| File | What it does |
|---|---|
| `index.html` | Page shell (fonts, CSS, script) |
| `css/style.css` | All styling (newsprint colour tokens at the top) |
| `js/config.js` | **Settings**: paper name, motto, location names, season, rank threshold, display toggles |
| `js/data.js` | Loads `data/pod.json` and `data/articles.json` |
| `js/stats.js` | Every stat (winrate, streaks, start player, rounds, rivalries…) as pure functions |
| `js/render.js` | HTML for every page |
| `js/app.js` | Routing (`#/`, `#/player/<name>`, `#/commanders`, `#/games`, `#/games/<name>`, `#/tidbits`), editions, caching |
| `data/pod.json` | The pod's games and card info, made by the importer |
| `tools/import-bgstats.ps1` | BG Stats export → `data/pod.json` |
| `tools/serve.ps1` | Local preview at http://localhost:8765/ |

## Pages

- **Front Page**: the written articles, newest on top (`data/articles.json`), closed by the statistics desk's standings story (always all games).
- **Tidbits**: the Card of the Match top 10 (most votes, ties to the most recent), colour standings (the five colours and every exact colour combination by win rate, plus the combinations never played), oddities & curiosities (funny facts found in the stats, each shown only when notable), key figures, the player standings, the rivalry table, "deck or player?", and the commanders above the pod average.
- **Players**: a profile per player, with how often they started and won as starter, rounds per win, longest win streak, fastest win, decks, results against the pod, and recent games.
  New players without games yet can be listed in `newcomers` in `js/config.js` (name, picture, caption): they get a profile with just their picture, in colour, until their first game is imported.
- **Commanders**: every commander with at least `minCommanderTableGames` games (2 by default, in `js/config.js`), sorted by winrate, with pilots, and average game time. Below it, the 10 most-played commanders with each one's arch-nemesis (the opposing commander that beat it most often) and best chance against (the opposing commander it beat in the largest share of at least `minMatchupGames` shared games, set in `js/config.js`).
- **Results**: every game, with rounds, duration, start player, winner, everyone's commander and the Card of the Match.

The edition switch in the masthead (*All games · Season 2026 · Season 2025 · … · Last 10*, one button per season, newest first) is remembered per page. Players, Commanders and Tidbits start on *All games*; Results starts on the current season; the Front Page has no edition switch (`DEFAULT_RANGE` in `js/app.js`). A player needs at least a quarter of the edition's games for a rank (`minGamesShare` in `js/config.js`); players below that are listed without one.

## Hosting

GitHub Pages serves the `main` branch from the repo root. Every push redeploys the site.
