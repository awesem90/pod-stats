// HTML for every page, set like an old broadsheet. Everything is built from the stats object.
import { CONFIG } from './config.js';
import { card, norm } from './data.js';
import { commanderCards, hipster, pct, dec1, fmtStreak, fmtMinutes, shortDate, longDate, monthYear, COLOR_NAME, COMBO_NAME } from './stats.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const playerHref = name => '#/player/' + encodeURIComponent(name);
const gamesHref = name => '#/games' + (name ? '/' + encodeURIComponent(name) : '');
const two = n => String(n).padStart(2, '0');
const roman = n => [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, '');
const plural = (n, word, many = word + 's') => `${n} ${n === 1 ? word : many}`;
// "Breeches, Brazen Plunderer & Malcolm, Keen-Eyed Navigator" -> "Breeches & Malcolm"
const shortName = parts => (parts || []).map(p => p.split(',')[0]).join(' & ');
const rounds = n => plural(n, 'round');
const scope = st => st.range === 'all' ? 'across all games' : st.range === 'last10' ? `over the last ${st.games.length} games` : `in the ${st.season} season`;
// *text* in article copy becomes italics; everything else is escaped.
const inline = s => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');

// Commander name(s) linked to Scryfall; partners get one link each ("Frodo… & Sam…").
function cmdLinks(parts, fallback = '—') {
  if (!parts || !parts.length) return esc(fallback);
  return parts.map(p => {
    const uri = card(p)?.uri || 'https://scryfall.com/search?q=' + encodeURIComponent('!"' + p + '"');
    return `<a class="scry" href="${esc(uri)}" target="_blank" rel="noopener">${esc(p)}</a>`;
  }).join(' &amp; ');
}

// "WBG" -> colour symbols + "Abzan".
const comboText = key => `${mana(key.split('').filter(Boolean))} ${COMBO_NAME[key]}`.trim();

// A favourite from stats ({ keys, n }); ties are shown together: "Esper / Mardu (6 each of 33 games)".
function favText(top, label, total) {
  if (!top) return '—';
  return top.keys.map(label).join(' / ') + ` (${top.n}${top.keys.length > 1 ? ' each' : ''} of ${plural(total, 'game')})`;
}

function mana(colors) {
  if (!colors || !colors.length) return '';
  return `<span class="mana">${colors.map(c => `<abbr class="m m-${c}" title="${COLOR_NAME[c]}">${c}</abbr>`).join('')}</span>`;
}

// A commander's art printed as a halftone newspaper photo, with its credit line.
function photo(parts, { caption = '', size = '' } = {}) {
  if (!CONFIG.showArtwork) return '';
  const info = (parts || []).map(card).find(i => i && i.art);
  if (!info) return '';
  return `<figure class="photo ${size}">
    <a class="halftone" href="${esc(info.uri)}" target="_blank" rel="noopener"><img src="${esc(info.art)}" alt="" loading="lazy" onerror="this.closest('figure').remove()"></a>
    <figcaption>${caption ? esc(caption) + ' ' : ''}<span class="credit">Illustration: ${esc(info.artist)} / Scryfall</span></figcaption>
  </figure>`;
}

const sectionHead = (title, extra = '') => `<h2 class="section-head"><span>${title}</span>${extra}</h2>`;

// ---------- Masthead ----------
export function header(st, screen) {
  const latest = st?.allGames.length ? st.allGames[st.allGames.length - 1].date : null;
  const firstYear = st?.allGames.length ? +st.allGames[0].date.slice(0, 4) : new Date().getFullYear();
  const vol = st ? roman(st.season - firstYear + 1) : 'I';
  const nav = [['overview', '#/', 'Front Page'], ['player', '#/player', 'Players'], ['commanders', '#/commanders', 'Commanders'], ['plays', '#/games', 'Results'], ['tidbits', '#/tidbits', 'Tidbits']];
  // All games first, then every season (newest first), then the last N games.
  const editions = [['all', 'All games'], ...(st?.seasons || []).slice().reverse().map(y => ['season-' + y, 'Season ' + y]), ['last10', 'Last ' + CONFIG.lastN]];
  return `
  <header class="masthead">
    <div class="ears">
      ${screen === 'overview'
        ? `<a class="seal" href="#/"><img src="assets/logo.webp" alt="Group logo: Commander? I hardly know her!" width="140" height="140"></a>`
        : `<p class="ear ear-left">${esc(CONFIG.motto)}</p>`}
      <a class="nameplate" href="#/">${esc(CONFIG.paper)}</a>
      <p class="ear ear-right">${latest ? 'Latest edition' : 'Going to press'}<br><span>Weather: chance of board wipes</span></p>
    </div>
    <div class="dateline">
      <span>VOL. ${vol} … No. ${st ? st.allGames.length : '—'}</span>
      <span class="dateline-date">${esc(CONFIG.city)}, ${latest ? longDate(latest).toUpperCase() : 'LOADING…'}</span>
      <span>${esc(CONFIG.price)}</span>
    </div>
    <nav class="sections" aria-label="Sections">${nav.map(([key, href, label]) => `<a href="${href}" class="${screen === key ? 'active' : ''}">${label}</a>`).join('')}</nav>
    ${st && screen !== 'overview' ? `<div class="edition" role="group" aria-label="Edition"><span>Edition:</span>${editions.map(([key, label]) =>
      `<button data-range="${key}" class="${st.edition === key ? 'active' : ''}" aria-pressed="${st.edition === key}">${esc(label)}</button>`).join('')}</div>` : ''}
  </header>`;
}

export function footer(generated) {
  return `<footer class="colophon">Set from the BG Stats export${generated ? ' of ' + esc(generated) : ''}. Card images via Scryfall; Magic: The Gathering © Wizards of the Coast.</footer>`;
}

// ---------- Front page ----------
function headline(st) {
  const [L, second] = st.ranked;
  if (!L) return 'No games in this edition yet';
  if (L.streak >= 3) return `${L.name} Unstoppable: ${L.streak} Straight Wins`;
  if (second && L.rate - second.rate >= 10) return `${L.name} Runs Away With the Pod`;
  if (second) return `${L.name} Leads, ${second.name} Close Behind`;
  return `${L.name} Tops the Pod`;
}

function standingsTable(st) {
  return `<table class="agate standings">
    <thead><tr><th>#</th><th class="l">Player</th><th title="Games">G</th><th title="Wins">W</th><th>%</th><th>Streak</th></tr></thead>
    <tbody>${st.players.map(p => `
      <tr class="${p.rank === 1 ? 'lead-row' : p.rank ? '' : 'unranked'}"><td>${p.rank || '—'}</td><td class="l"><a href="${playerHref(p.name)}">${esc(p.name)}</a></td>
      <td>${p.games}</td><td>${p.wins}</td><td class="b">${p.rate}</td><td>${fmtStreak(p.streak)}</td></tr>`).join('')}</tbody>
  </table>
  <p class="agate-note">Pod average: ${dec1(st.avg)}% wins per seat.${st.ranked.length < st.players.length ? ` A rank takes at least ${st.minGames} games.` : ''}</p>`;
}

// A written game report from data/articles.json.
// Body items: a string is a paragraph, { quote } a pull quote, { flavor, source } in-world flavour text,
// { verse: [lines] } one stanza of a poem, { image, caption, imageFit } a picture between the paragraphs.
const figure = (src, { caption, credit, imageFit, imageFocus } = {}) => `<figure class="photo${imageFit === 'full' ? ' full' : ''}"><span class="halftone"><img src="${esc(src)}" alt="" loading="lazy"${imageFocus ? ` style="object-position:${esc(imageFocus)}"` : ''}></span>${caption || credit ? `<figcaption>${caption ? inline(caption) + ' ' : ''}${credit ? `<span class="credit">${esc(credit)}</span>` : ''}</figcaption>` : ''}</figure>`;
const bodyItem = b => typeof b === 'string' ? `<p>${inline(b)}</p>`
  : b.image ? figure(b.image, b)
  : b.verse ? `<p class="verse">${b.verse.map(l => `<span class="line">${inline(l)}</span>`).join('')}</p>`
  : b.flavor ? `<p class="flavor">${inline(b.flavor)}${b.source ? `<cite>${esc(b.source)}</cite>` : ''}</p>`
  : `<p class="pull">${inline(b.quote)}</p>`;

// top: the lead story's big headline; wide: photo beside the text (used when the report spans the page).
function report(a, { top = false, wide = false } = {}) {
  const body = a.body.map(bodyItem).join('');
  return `
  <article class="report${top ? ' top' : ''}${wide ? ' wide' : ''}">
    <p class="kicker">${esc(a.kicker || 'Report')} · ${longDate(a.date)}</p>
    <h2 class="report-head">${esc(a.headline)}</h2>
    ${a.deck ? `<p class="deck">${inline(a.deck)}</p>` : ''}
    ${a.byline ? `<p class="byline">${esc(a.byline)}</p>` : ''}
    <div class="report-body">
    ${a.image ? figure(a.image, a) : ''}
    <div class="story">${body}</div>
    ${a.numbers?.length ? `<aside class="numbers"><h3>By the numbers</h3><dl>${a.numbers.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></aside>` : ''}
    </div>
  </article>`;
}

// ---------- Front page: the written articles only ----------
export function overview(articles = [], st = null) {
  // The newest report leads the page at full width; the older ones follow in columns,
  // and the statistics desk's standings story closes the page.
  const [topStory, ...more] = articles.slice(0, CONFIG.frontPageArticles);
  return `
  <div class="page">
    ${topStory ? `<section class="top-story">${report(topStory, { top: true, wide: true })}</section>` : ''}
    ${more.length ? `<section class="reports">${more.map(a => report(a, { wide: more.length === 1 })).join('')}</section>` : ''}
    ${st ? `<section class="desk-story">${statsStory(st)}</section>` : ''}
  </div>`;
}

// The statistics desk's lead story ("Bart Leads, Mauro Close Behind"), written from the standings.
function statsStory(st) {
  const L = st.ranked[0];
  const second = st.ranked[1];
  const fw = st.fastestWin;
  const verdict = st.starterRate > st.starterChance + 8 ? 'A clear edge for whoever goes first.'
    : st.starterRate < st.starterChance - 8 ? 'Going first looks more like a handicap.' : 'There is hardly an edge to speak of.';

  const story = L ? `
    <p><span class="city">${esc(CONFIG.city)}</span> — ${esc(L.name)} sits atop the pod ${scope(st)}. In ${plural(L.games, 'game')}, ${esc(L.name)} took ${plural(L.wins, 'win')}, a win rate of ${L.rate}% against a pod average of ${dec1(st.avg)}%.${L.mainDeck ? ` The commander of choice: ${esc(L.mainDeck)}.` : ''}</p>
    ${second ? `<p>In second place is ${esc(second.name)}, with ${second.rate}% from ${plural(second.games, 'game')}${second.streak >= 2 ? `, winning ${second.streak} in a row` : ''}.</p>` : ''}
    ${st.starterGames ? `<p>Does going first pay off? Of the ${st.starterGames} games with a recorded start player, the starter won ${st.starterWins}: ${st.starterRate}%. Pure chance would give ${Math.round(st.starterChance)}%. ${verdict}</p>` : ''}
    ${st.roundGames ? `<p>A game lasts ${dec1(st.avgRounds)} rounds on average${st.avgMinutes ? `, or ${fmtMinutes(st.avgMinutes)}` : ''}.${fw ? ` The fastest win belongs to ${esc(fw.player)}${fw.commander ? ` with ${esc(fw.commander)}` : ''}: ${rounds(fw.rounds)}, on ${longDate(fw.date)}.` : ''}</p>` : ''}`
    : '<p>No games have been played in this edition yet.</p>';

  return `
  <article class="lead-story">
    <p class="kicker">From the statistics desk · ${st.range === 'all' ? 'all games' : st.range === 'last10' ? 'the last ' + st.games.length + ' games' : 'season ' + st.season}</p>
    <h2 class="headline">${esc(headline(st))}</h2>
    <p class="deck">${L ? `A ${L.rate}% win rate after ${plural(L.games, 'game')}; the start player wins ${st.starterRate}%` : ''}</p>
    <p class="byline">By our statistics desk</p>
    ${L ? photo(L.mainParts, { caption: `${L.name} played ${L.mainDeck} most often.`, size: 'lead' }) : ''}
    <div class="story">${story}</div>
  </article>`;
}

// The five colours and every exact colour combination, ranked by win rate.
function colourTables(cs) {
  const row = (i, label, t) => `<tr><td>${i + 1}</td><td class="l">${label}</td><td>${t.games}</td><td>${t.wins}</td><td class="b">${t.rate}</td></tr>`;
  const head = first => `<thead><tr><th>#</th><th class="l">${first}</th><th title="Games">G</th><th title="Wins">W</th><th>%</th></tr></thead>`;
  return {
    colours: `
      ${sectionHead('Colour standings')}
      <p class="small">A deck counts for every colour in its identity.</p>
      <table class="agate">${head('Colour')}
        <tbody>${cs.colours.map((t, i) => row(i, `${mana([t.key])} ${COLOR_NAME[t.key]}`, t)).join('')}</tbody>
      </table>`,
    combos: `
      ${sectionHead('Every colour combination')}
      <p class="small">Each deck counts once, for its exact colour identity. Ties go to the combination played most.</p>
      <table class="agate combos">${head('Combination')}
        <tbody>${cs.combos.map((t, i) => row(i, `${comboText(t.key)} <span class="kind">${t.kind.toLowerCase()}</span>`, t)).join('')}</tbody>
      </table>
      ${cs.unplayed.length ? `<p class="agate-note">Never played: ${cs.unplayed.map(k => COMBO_NAME[k]).join(', ')}.</p>` : ''}`,
  };
}

// ---------- Tidbits: standings, colours, figures, rivalries and oddities ----------
export function tidbits(st) {
  const colours = colourTables(st.colourStandings);

  const facts = [
    ['Games played', st.games.length],
    ['Players', st.players.length],
    ['Average at the table', dec1(st.avgSeats)],
    ['Different commanders', st.uniqueCommanders],
    ['Average rounds', st.roundGames ? dec1(st.avgRounds) : '—'],
    ['Average length', st.avgMinutes ? fmtMinutes(st.avgMinutes) : '—'],
    ['Start player wins', st.starterGames ? `${st.starterRate}%` : '—'],
    ['Longest game', st.longestGame ? `${fmtMinutes(st.longestGame.minutes)} (${shortDate(st.longestGame.date)})` : '—'],
  ];

  // Licensed worlds (Lord of the Rings, Final Fantasy, Marvel, ...) against regular Magic.
  const ub = st.ub;
  const ubFacts = [
    ['Decks from Universes Beyond', ub.seats ? `${ub.ub} of ${ub.seats} (${ub.share}%)` : '—'],
    ['Win rate of UB decks', ub.ub ? `${ub.rate}%` : '—'],
    ['Win rate of all other decks', ub.seats > ub.ub ? `${ub.restRate}%` : '—'],
    ['Most-played UB commander', ub.topName ? `${esc(shortName(ub.topName.split(' & ')))} (${plural(ub.topGames, 'game')})` : '—'],
  ];

  const n = st.names.length;
  const matrix = !CONFIG.showRivalry ? '' : `
    <section class="col">
      ${sectionHead('Rivalries')}
      <p class="small">Win rate of the player in the row when the player in the column is also at the table.</p>
      ${n < 2 ? '<p class="small">Too few players for a table.</p>' : `
      <div class="scroll"><table class="agate matrix">
        <thead><tr><th></th>${st.names.map(x => `<th title="${esc(x)}">${esc(x.slice(0, 3))}</th>`).join('')}</tr></thead>
        <tbody>${st.matrix.map(row => `<tr><th class="l">${esc(row.name)}</th>${row.cells.map(c => {
          if (!c) return '<td class="diag">—</td>';
          if (!c.games) return '<td class="diag" title="Never at the same table">·</td>';
          const t = Math.min(1, Math.max(0, (c.rate - 8) / 40));
          return `<td title="${esc(row.name)} with ${esc(c.vs)}: ${c.rate}% in ${plural(c.games, 'game')}" style="background:rgba(26,24,20,${(t * 0.85).toFixed(2)});color:${t > 0.55 ? '#F3EEE2' : 'inherit'}">${c.rate}</td>`;
        }).join('')}</tr>`).join('')}</tbody>
      </table></div>`}
    </section>`;

  const strong = st.strong.length ? `<div class="features">${st.strong.slice(0, 4).map(c => `
    <article class="feature">
      ${photo(c.parts, { size: 'small' })}
      <h3><a href="#/commanders">${esc(c.name)}</a></h3>
      <p class="byline">${esc(c.pilotList.map(p => p.name).join(', '))} ${mana(c.colors)}</p>
      <p class="feature-stat"><b>${c.rate}%</b> · ${c.wins}W–${c.games - c.wins}L in ${plural(c.games, 'game')}</p>
    </article>`).join('')}</div>`
    : `<p class="small">No commander with at least ${CONFIG.minCommanderGames} games above the pod average yet.</p>`;

  const shared = st.shared.length ? st.shared.slice(0, 6).map(c => `
    <div class="duel">
      <h3>${esc(c.name)} <span class="small">· ${plural(c.games, 'game')}</span></h3>
      ${c.pilotList.map(p => { const v = pct(p.wins, p.games); return `
        <div class="bar-row"><span class="bar-name">${esc(p.name)}</span><span class="bar"><span style="width:${Math.min(100, v)}%"></span></span><span class="bar-val">${v}% <span class="small">(${p.wins}/${p.games})</span></span></div>`; }).join('')}
    </div>`).join('')
    : '<p class="small">No commander has been played by two players yet.</p>';

  const odd = st.oddities.length ? `
    <section>
      ${sectionHead('Oddities &amp; curiosities', '<span class="small">funny things in the numbers</span>')}
      <div class="oddities">${st.oddities.map(o => `
        <article class="oddity"><h3>${esc(o.title)}</h3><p>${inline(o.text)}</p></article>`).join('')}
      </div>
    </section>` : '';

  // Win rate by mana value: a column per mana value, with a dotted line at what luck alone would give.
  const curve = st.curve;
  const peak = Math.max(curve.chance, ...curve.columns.map(c => c.rate), 1);
  // Leave headroom above the tallest column for its label.
  const scale = v => Math.round(v / Math.max(50, Math.ceil(peak * 1.15 / 10) * 10) * 100);
  const curveChart = curve.columns.length ? `
    <section>
      ${sectionHead('Win rate by mana value')}
      <p class="small">Each deck counts once, at its commander's mana value (partners: the more expensive one). The dotted line is ${curve.chance}%, what a deck would win by luck alone.</p>
      <div class="curve" role="img" aria-label="Win rate by commander mana value">
        ${curve.columns.map(c => `
        <div class="curve-col${c.games ? '' : ' empty'}">
          <div class="curve-plot"><span class="curve-chance" style="bottom:${scale(curve.chance)}%"></span><span class="curve-bar" style="height:${c.games ? scale(c.rate) : 0}%"><b>${c.games ? c.rate + '%' : '—'}</b></span></div>
          <div class="curve-mv">${c.mv}</div>
          <div class="curve-n small">${c.games ? `${c.wins}/${c.games}` : 'none'}</div>
        </div>`).join('')}
      </div>
    </section>` : '';

  // Pod awards. Ties share the title; a player whose score is null doesn't compete (no priced or ranked
  // commander, too few starts or timed wins). low: the lowest score wins instead of the highest.
  const award = (score, fmt, low = false) => {
    const scored = st.players.map(p => ({ name: p.name, v: score(p) })).filter(x => x.v !== null);
    if (!scored.length) return '—';
    const top = (low ? Math.min : Math.max)(...scored.map(x => x.v));
    const who = scored.filter(x => x.v === top).map(x => `<a href="${playerHref(x.name)}">${esc(x.name)}</a>`);
    return `${who.join(' &amp; ')} <span class="small">(${fmt(top)})</span>`;
  };
  const cardsOf = p => commanderCards([...p.decks.values()].flatMap(d => d.parts));
  const euro = p => { const v = cardsOf(p).price; return v === null ? null : Math.round(v * 100) / 100; };
  // At least 3 starts or 3 wins with rounds recorded, so one lucky game doesn't take the title.
  const MIN = 3;
  const timedWins = p => p.winList.filter(w => w.rounds).length;
  const awards = [
    ['Always at the Table', award(p => p.games, v => `${v} games`), 'The most games played.'],
    ['Hipster King', award(p => cardsOf(p).hipster, v => `most obscure commanders, index ${v}`), 'Most obscure commanders: the highest Hipster index (see the player pages).'],
    ['Deck Collector', award(p => p.decks.size, v => `${v} different commanders`), 'The most different commanders played; partner pairs count as one deck.'],
    ['UB Fanboy', award(p => p.games ? pct(p.ubGames, p.games) : null, v => `${v}% Universes Beyond`), 'Most games with a Universes Beyond commander, as a share of their games.'],
    ['The Threat', award(p => p.qualified ? p.exact : null, v => `wins ${Math.round(v)}% of their games`), `The best win rate, among players with at least ${st.minGames} games (the same minimum as the standings).`],
    ['Opening Master', award(p => p.starts >= MIN ? pct(p.startWins, p.starts) : null, v => `wins ${v}% when going first`), `The best win rate as start player, with at least ${MIN} starts.`],
    ['Craziest Streaker', award(p => p.bestStreak || null, v => `${v} wins in a row`), 'The longest run of wins in a row in this edition.'],
    ['cEDH Student', award(p => p.fastest ? p.fastest.rounds : null, v => `won in ${rounds(v)}`, true), 'The fastest win: the fewest rounds in one game, where the rounds were recorded.'],
    ['Speed Demon', award(p => timedWins(p) >= MIN ? Math.round(p.winRounds * 10) / 10 : null, v => `wins in ${dec1(v)} rounds on average`, true), `The fewest rounds per win on average, with at least ${MIN} wins where the rounds were recorded.`],
    ['Big Spender', award(euro, v => '€' + v.toFixed(2) + ' per commander'), 'The costliest average commander, cheapest paper printing in euros.'],
    ['Penny Pincher', award(euro, v => '€' + v.toFixed(2) + ' per commander', true), 'The cheapest average commander, cheapest paper printing in euros.'],
  ];
  const awardsTable = `
    <section>
      ${sectionHead('The Pod Awards')}
      <dl class="facts awards">${awards.map(([k, v, t]) => `<dt title="${esc(t)}">${k}</dt><dd>${v}</dd>`).join('')}</dl>
    </section>`;

  // The ten most common creature types among the commanders, with the commanders behind each.
  const typesTable = st.creatureTypes.length ? `
    <section>
      ${sectionHead('Creature types', '<span class="small">top 10 among our commanders</span>')}
      <p class="small">Ranked by how many different commanders share the type. A deck counts once per type, even when both partners have it.</p>
      <table class="agate types-table">
        <thead><tr><th>#</th><th class="l">Type</th><th title="Different commanders">Cmdrs</th><th title="Games">G</th><th title="Wins">W</th><th>%</th><th class="l opt">Commanders</th></tr></thead>
        <tbody>${st.creatureTypes.map((t, i) => `<tr><td>${i + 1}</td><td class="l"><span class="cmd-name">${esc(t.type)}</span></td>
          <td class="b">${t.commanders.length}</td><td>${t.games}</td><td>${t.wins}</td><td class="b">${t.rate}</td>
          <td class="l opt small">${t.commanders.map(n => esc(shortName([n]))).join(', ')}</td></tr>`).join('')}</tbody>
      </table>
    </section>` : '';

  return `
  <div class="page">
    <p class="kicker">Tidbits · ${st.range === 'all' ? 'all games' : st.range === 'last10' ? 'the last ' + st.games.length + ' games' : 'season ' + st.season}</p>
    <h1 class="headline">The Numbers Behind the Pod</h1>

    ${awardsTable}

    <section class="tidbits-top">
      <section class="col">
        ${sectionHead('Key figures')}
        <dl class="facts pairs">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
        ${sectionHead('Card of the Match')}
        <p class="small">The ten cards voted card of the match most often. Ties go to the most recent vote.</p>
        ${st.cotm.length ? `<table class="agate cotm-table">
          <thead><tr><th>#</th><th class="l">Card</th><th title="Times voted card of the match">Times</th><th>Last</th></tr></thead>
          <tbody>${st.cotm.map((c, i) => { const info = card(c.name); return `<tr><td>${i + 1}</td>
            <td class="l">${info?.uri ? `<a class="scry" href="${esc(info.uri)}" target="_blank" rel="noopener">${esc(c.name)}</a>` : esc(c.name)}</td>
            <td class="b">${c.times}</td><td>${shortDate(c.last)} ${c.last.slice(2, 4)}</td></tr>`; }).join('')}</tbody>
        </table>` : '<p class="small">No card of the match recorded in this edition yet.</p>'}
        ${colours.colours}
      </section>
      <section class="col rule-left">${colours.combos}
        ${sectionHead('Universes Beyond Commanders')}
        <p class="small">Commanders from licensed worlds: Lord of the Rings, Final Fantasy, Marvel, Fallout and friends.</p>
        <dl class="facts ub">${ubFacts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
      </section>
    </section>

    ${curveChart}

    ${matchupTable(st)}

    ${typesTable}

    ${odd}

    <section class="three">
      <section class="col">
        ${sectionHead('Player standings')}
        ${standingsTable(st)}
      </section>
      ${matrix}
      <section class="col">
        ${sectionHead('The deck or the player?')}
        <p class="small">Same commander, different pilot. Where the bars diverge, the difference is the player.</p>
        ${shared}
      </section>
    </section>

    ${st.rivalries.length ? `<section class="quotes">${st.rivalries.map(r => `<blockquote>${esc(r)}</blockquote>`).join('')}</section>` : ''}

    <section>
      ${sectionHead('Commanders above average', `<a class="more" href="#/commanders">All commanders →</a>`)}
      ${strong}
    </section>
  </div>`;
}

// "3 days (last play 12-11-26)", counted from today; the date as DD-MM-YY.
function lastPlayed(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  const now = new Date();
  const days = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(y, m - 1, d)) / 864e5);
  const ago = days <= 0 ? 'today' : days === 1 ? '1 day ago' : `${days} days ago`;
  return `${ago} <span class="nowrap">(last play ${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}-${String(y).slice(2)})</span>`;
}

// ---------- Player profile ----------
export function profile(st, name) {
  const p = st.players.find(x => norm(x.name) === norm(name));
  // Newcomers (CONFIG.newcomers) are listed until they have played a game.
  const newcomers = (CONFIG.newcomers || []).filter(n => !st.firstSeen[n.name]);
  const nc = !p && newcomers.find(n => norm(n.name) === norm(name));
  const names = [...st.players.map(x => x.name), ...newcomers.map(n => n.name)].sort((a, b) => a.localeCompare(b));
  const active = p ? p.name : nc ? nc.name : null;
  const switcher = `<nav class="switcher">${names.map(n => `<a href="${playerHref(n)}" class="${n === active ? 'active' : ''}">${esc(n)}</a>`).join('')}</nav>`;
  if (nc) return `
  <div class="page">
    ${switcher}
    <section class="newcomer">
      <h1 class="headline">${esc(nc.name)}</h1>
      <figure class="photo full"><span class="halftone"><img src="${esc(nc.image)}" alt="${esc(nc.name)}"></span>${nc.caption ? `<figcaption>${inline(nc.caption)}</figcaption>` : ''}</figure>
    </section>
  </div>`;
  if (!p) return `<div class="page">${switcher}<p class="small">${esc(name || '')} played no games in this edition.</p></div>`;

  const decks = [...p.decks.values()].map(d => ({ ...d, rate: pct(d.wins, d.games), exact: d.wins / d.games }))
    .sort((a, b) => b.games - a.games || b.exact - a.exact);
  // One lucky game shouldn't make a "best deck": prefer decks played at least twice.
  const tried = decks.filter(d => d.games >= 2);
  const best = (tried.length ? tried : decks).slice().sort((a, b) => b.exact - a.exact || b.games - a.games)[0];
  // Colour habits count all of this player's games, whatever the edition (see stats.js).
  const { color: fav, combo, games: allGames } = p.palette;
  const since = st.firstSeen[p.name];
  // Hipster index and price tag over the distinct commander cards played in this edition (see stats.js).
  const cc = commanderCards(decks.flatMap(d => d.parts));
  const eur = v => '€' + v.toFixed(2);

  const facts = [
    ['Games', p.games],
    ['Went first', p.starts ? `${p.starts}×, won ${p.startWins} of those (${pct(p.startWins, p.starts)}%)` : '—'],
    ['Average game length', p.avgMinutes ? `${fmtMinutes(p.avgMinutes)}${p.rounds.length ? ` (${dec1(p.avgRounds)} rounds)` : ''}` : '—'],
    ['Average rounds per win', p.winRounds ? dec1(p.winRounds) : '—'],
    ['Last played', lastPlayed(st.lastPlayed[p.name])],
    ['Longest win streak ever', st.bestStreakEver[p.name] ? plural(st.bestStreakEver[p.name], 'win') + ' in a row' : '—'],
    ['Fastest win', p.fastest ? `${rounds(p.fastest.rounds)}, ${shortDate(p.fastest.date)}` : '—'],
    ['Best deck', best ? `${esc(best.name)} (${best.rate}%)` : '—'],
    ['<span title="How obscure this player\'s commanders are, 0 to 100. Each commander scores 100 × √(EDHREC rank ÷ 20,000), capped at 100: a staple scores near 0, rank 5,000 scores 50. The index is the average over every commander played, each counted once.">Hipster index</span>',
      cc.hipster === null ? '—' : `${cc.hipster} / 100${cc.obscure && cc.ranked > 1 ? ` <span class="small">(most obscure: ${esc(cc.obscure.name)}, ${hipster(cc.obscure.edhrec)})</span>` : ''}`],
    ['<span title="Average price of this player\'s commander cards, each counted once: the cheapest paper printing on Scryfall, in euros (Cardmarket).">Average commander price</span>',
      cc.price === null ? '—' : `${eur(cc.price)}${cc.priciest && cc.priced > 1 ? ` <span class="small">(priciest: ${esc(cc.priciest.name)}, ${eur(cc.priciest.eur)})</span>` : ''}`],
    ['Universes Beyond Commander', `${p.ubGames} of ${plural(p.games, 'game')} (${pct(p.ubGames, p.games)}%)`],
    ['Favourite colour', favText(fav, k => `${mana([k])} ${COLOR_NAME[k]}`, allGames)],
    ['Favourite colour combination', favText(combo, comboText, allGames)],
  ];

  const link = (CONFIG.playerLinks || {})[p.name];

  const vs = st.matrix.find(r => r.name === p.name).cells.filter(c => c && c.games).sort((a, b) => b.rate - a.rate);

  const log = p.log.slice(-8).reverse().map(({ game, seat }) => `
    <tr><td>${shortDate(game.date)}</td><td class="l">${cmdLinks(seat.parts)}</td>
    <td>${game.rounds || '—'}</td><td>${seat.starter ? '◆' : ''}</td><td class="b">${seat.win ? 'W' : 'L'}</td></tr>`).join('');

  return `
  <div class="page">
    ${switcher}
    <section class="front">
      <article class="lead-story">
        <p class="kicker">Player profile</p>
        ${link ? `<p class="player-link"><a href="${esc(link.url)}" target="_blank" rel="noopener">${esc(link.label)} →</a></p>` : ''}
        <h1 class="headline">${esc(p.name)}</h1>
        ${since ? `<p class="deck">Playing since ${monthYear(since)}.</p>` : ''}
        <dl class="facts wide">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
        ${sectionHead('Decks')}
        <table class="agate">
          <thead><tr><th class="l">Commander</th><th title="Games">G</th><th title="Wins">W</th><th>%</th></tr></thead>
          <tbody>${decks.map(d => `<tr><td class="l">${cmdLinks(d.parts, d.name)} ${mana(d.colors)}</td><td>${d.games}</td><td>${d.wins}</td><td class="b">${d.rate}</td></tr>`).join('')}</tbody>
        </table>
        ${sectionHead('Recent games', `<a class="more" href="${gamesHref(p.name)}">All results →</a>`)}
        <table class="agate">
          <thead><tr><th>Date</th><th class="l">Commander</th><th title="Rounds">Rnd</th><th title="Went first">1st</th><th>Result</th></tr></thead>
          <tbody>${log}</tbody>
        </table>
      </article>
      <aside class="col rule-left">
        ${photo(p.mainParts, { caption: p.mainDeck ? `Commander of choice: ${p.mainDeck}.` : '' })}
        ${sectionHead('Against the pod')}
        <p class="small">Win rate when this player is also at the table.</p>
        <table class="agate"><tbody>${vs.map(c => `<tr><td class="l"><a href="${playerHref(c.vs)}">${esc(c.vs)}</a></td><td class="b">${c.rate}%</td><td class="small">${plural(c.games, 'game')}</td></tr>`).join('')}</tbody></table>
      </aside>
    </section>
  </div>`;
}

// ---------- All commanders ----------
export function commanders(st) {
  // Commanders with too few games are left out of the main table (CONFIG.minCommanderTableGames).
  const shown = st.commanders.filter(c => c.games >= CONFIG.minCommanderTableGames);
  const hidden = st.commanders.length - shown.length;
  const rows = shown.map((c, i) => {
    const thumb = c.parts.map(card).find(i => i && i.art);
    return `
    <tr>
      <td>${i + 1}</td>
      <td class="thumb-cell">${thumb && CONFIG.showArtwork ? `<span class="halftone thumb"><img src="${esc(thumb.art)}" alt="" loading="lazy"></span>` : ''}</td>
      <td class="l"><a class="cmd-name" href="${esc(thumb?.uri || '#/commanders')}" target="_blank" rel="noopener">${esc(c.name)}</a> ${mana(c.colors)}
        <span class="pilots">${c.pilotList.map(p => `<a href="${playerHref(p.name)}">${esc(p.name)}</a>${c.pilotList.length > 1 ? ` (${p.wins}/${p.games})` : ''}`).join(', ')}</span></td>
      <td>${c.games}</td><td>${c.wins}</td><td class="b">${c.rate}</td>
      <td class="nowrap">${c.minutes.length ? fmtMinutes(c.avgMinutes) : '—'}</td>
    </tr>`;
  }).join('');
  return `
  <div class="page">
    <p class="kicker">The rankings</p>
    <h1 class="headline">Commander Ranking</h1>
    <p class="deck">Listing all commanders with at least two games played.</p>
    <table class="agate commanders-table">
      <thead><tr><th>#</th><th class="thumb-cell"></th><th class="l">Commander and pilots</th><th title="Games">G</th><th title="Wins">W</th><th>%</th>
        <th title="Average game time">AVG Time</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="7">No commanders in this edition.</td></tr>'}</tbody>
    </table>
    <p class="agate-note">G = games, W = wins, AVG Time = average game length. Pod average: ${dec1(st.avg)}%.</p>
  </div>`;
}

// An opposing commander in a matchup cell: short name (full name on hover) and the count behind it.
const foe = (t, n, verb) => t
  ? `<span class="foe" title="${esc(t.name)}">${esc(shortName(t.parts))}</span><span class="small">${verb} ${n} of ${t.games}</span>`
  : '—';

// The ten most-played commanders, with the opponent that beats them most and the one they beat best.
function matchupTable(st) {
  const list = st.mostPlayedCommanders;
  if (!list.length) return '';
  const rows = list.map((c, i) => `
    <tr>
      <td>${i + 1}</td>
      <td class="l"><span class="cmd-name">${esc(shortName(c.parts))}</span> ${mana(c.colors)}</td>
      <td>${c.games}</td><td class="opt">${c.wins}</td><td class="b">${c.rate}</td>
      <td class="nowrap opt">${c.minutes.length ? fmtMinutes(c.avgMinutes) : '—'}</td>
      <td class="l matchup">${foe(c.nemesis, c.nemesis?.losses, 'lost')}</td>
      <td class="l matchup">${foe(c.prey, c.prey?.wins, 'won')}</td>
    </tr>`).join('');
  return `<section class="matchups">
    ${sectionHead('Commander Nemeses', '<span class="small">the 10 most-played commanders</span>')}
    <table class="agate matchups-table">
      <thead><tr><th>#</th><th class="l">Commander</th><th title="Games">G</th><th class="opt" title="Wins">W</th><th>%</th><th class="opt" title="Average game time">AVG Time</th>
        <th class="l">Arch-nemesis</th><th class="l">Best chance against</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="agate-note">Arch-nemesis: the opposing commander that won most often when both were at the table. Best chance against: the opposing commander this one beat in the largest share of their games together (at least ${plural(CONFIG.minMatchupGames, 'shared game')}). “Lost 2 of 3” means they met three times and the opponent won two of those games. Samples are small, so read the counts, not just the names.</p>
  </section>`;
}

// ---------- All games ----------
export function plays(st, filter) {
  const names = [...new Set(st.games.flatMap(g => g.seats.map(s => s.player)))].sort((a, b) => a.localeCompare(b));
  const who = filter && names.find(n => norm(n) === norm(filter));
  const list = (who ? st.games.filter(g => g.seats.some(s => s.player === who)) : st.games).slice().reverse();
  const number = new Map(st.allGames.map((g, i) => [g.id, i + 1]));

  const chips = ['', ...names].map(n => `<a href="${gamesHref(n)}" class="${(who || '') === n ? 'active' : ''}">${n ? esc(n) : 'Everyone'}</a>`).join('');

  const item = g => {
    const winners = g.seats.filter(s => s.win);
    const starter = g.seats.find(s => s.starter);
    const head = winners.length === 1 ? `${winners[0].player} wins with ${shortName(winners[0].parts) || 'an unknown deck'}`
      : winners.length > 1 ? `${winners.map(w => w.player).join(' and ')} share the win` : 'No winner';
    const meta = [g.rounds ? rounds(g.rounds) : '', g.minutes ? fmtMinutes(g.minutes) : '', starter ? starter.player + ' went first' : ''].filter(Boolean).join(' · ');
    const cotm = g.card ? card(g.card) : null;
    return `
    <article class="result">
      <p class="kicker">No. ${number.get(g.id)} · ${longDate(g.date)}${g.location ? ' · ' + esc(g.location) : ''}</p>
      <h3>${esc(head)}</h3>
      ${meta ? `<p class="byline">${meta}</p>` : ''}
      <table class="agate">
        <tbody>${g.seats.map(s => `<tr${s.win ? ' class="won"' : ''}>
          <td class="l"><a href="${playerHref(s.player)}">${esc(s.player)}</a>${s.starter ? ' <span title="Went first">◆</span>' : ''}</td>
          <td class="l">${esc(s.commander || '—')}</td><td class="b">${s.win ? 'W' : ''}</td></tr>`).join('')}</tbody>
      </table>
      ${g.card ? `<p class="cotm">${cotm?.image ? `<a class="halftone card-img" href="${esc(cotm.uri)}" target="_blank" rel="noopener"><img src="${esc(cotm.image)}" alt="" loading="lazy"></a>` : ''}
        <span><span class="small-caps">Card of the match</span><br>${esc(g.card)}</span></p>` : ''}
    </article>`;
  };

  return `
  <div class="page">
    <p class="kicker">Results</p>
    <h1 class="headline">Every Game</h1>
    <p class="deck">${st.range === 'last10' && !who ? `The last ${plural(list.length, 'game')}` : `${plural(list.length, 'game')} ${scope(st)}`}${st.roundGames ? `; ${dec1(st.avgRounds)} rounds on average` : ''}${st.starterGames ? `; the start player won ${st.starterRate}%` : ''}. ◆ = went first.</p>
    <nav class="switcher">${chips}</nav>
    <div class="results">${list.length ? list.map(item).join('') : '<p class="small">No games found.</p>'}</div>
  </div>`;
}

// ---------- Loading and errors ----------
export function skeleton() {
  return `<div class="page"><p class="kicker">Going to press</p><h1 class="headline">The paper is being printed…</h1><div class="sk"></div><div class="sk short"></div></div>`;
}

export function errorPanel(message) {
  return `<div class="page"><p class="kicker">Misprint</p><h1 class="headline">The paper could not be printed</h1><p class="deck">${esc(message)}</p></div>`;
}
