// Everything you are likely to tweak lives here.
export const CONFIG = {
  // Generated from a BG Stats export by tools/import-bgstats.ps1
  dataFile: 'data/pod.json',
  // Front-page articles, newest first. Add an entry to publish one.
  articlesFile: 'data/articles.json',

  // Masthead
  paper: 'The Pod Times',
  motto: '“All the Stats That Are Fit to Print.”',
  city: 'AMSTERDAM',
  price: 'PRICE: ONE MANA',

  // BG Stats location names, as shown on the site
  locationNames: { Elders: 'Away', Thuis: 'Home', 'Zonder mij': 'Without Sem' },

  // Stats
  season: 'auto',           // a year like 2026, or 'auto' = the latest year with games
  minGamesShare: 0.15,      // a rank needs at least this share of the edition's games
  minCommanderGames: 3,     // "Commanders above average" threshold
  minCommanderTableGames: 2, // the main commanders table leaves out commanders with fewer games
  minMatchupGames: 1,       // shared games a commander needs with an opponent for "best chance against"
  lastN: 10,                // the "Last N" edition
  frontPageArticles: 12,    // how many of the newest articles the front page shows

  // Players who are in the pod but have no games yet. They get a profile page
  // (just their picture, in colour) until their first game shows up in pod.json.
  newcomers: [
    { name: 'Sam', image: 'assets/players/sam.gif' },
  ],

  // Links shown under "Player profile" on a player's page, e.g. their deck folder.
  playerLinks: {
    Sem: { label: 'Decks on Archidekt', url: 'https://archidekt.com/folders/1384900' },
  },

  // Display
  showArtwork: true,
  showRivalry: true,
};
