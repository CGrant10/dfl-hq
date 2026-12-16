import {broadcastEdition} from './broadcast-edition.js';
import {playerWeekDetailHtml} from './player-week-detail-model.js';
import {dailyBroadcast} from './daily-broadcast.js';
import { playerScorePhase } from './game-day-player-rows.js';
import { matchupPhase, matchupSummary } from './clubhouse-matchup-model.js';
import { esc } from './ui.js';
import { playerIdentity } from './player-presentation.js';
import { teamPortrait } from './team-presentation.js';
import { isDefensePlayer, playerScoreTemperature, thermalScore } from './score-temperature.js';

/** The front page is dated at render time, rather than frozen to the mock. */
export function homeNewspaperMasthead({ now = new Date(), founded = 2017,seasonYear=null } = {}) {
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).filter(part=>part.type!=='literal').map(part=>[part.type,part.value]));
  const year=Number(parts.year),date=`${parts.year}-${parts.month}-${parts.day}`;
  const season = (Number.isInteger(Number(seasonYear))&&Number(seasonYear)>=founded?Number(seasonYear):year) - founded + 1;
  const anniversary = season > 0 && season % 10 === 0;
  return `<header class="home-newspaper-masthead">
    <div class="home-newspaper-date"><time datetime="${esc(date)}">${esc(now.toLocaleDateString('en-US', { timeZone:'America/Chicago',weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' }))}</time><span data-home-edition-week hidden></span></div>
    <div class="home-newspaper-name"><h1>The DFL Daily</h1><p data-home-season-founded="${founded}" class="home-newspaper-edition${anniversary ? ' is-anniversary dfl-anniversary' : ''}">${anniversary ? `<span class="dfl-anniversary__number">${season}</span> <span class="dfl-anniversary__label">SEASONS</span>` : `Season ${season} · Est. ${esc(founded)}`}</p></div>
  </header>`;
}

export function homeSectionLinks() {
  return `<nav class="home-newspaper-sections" aria-label="Home sections"><button type="button" data-home-jump="scores">Matchup</button><button type="button" data-home-jump="lead">Broadcast</button><button type="button" data-home-jump="week">Your week</button><button type="button" data-home-jump="league">League</button><button type="button" data-home-jump="archive">Archive</button></nav>`;
}

/** Current stories lead a fuller edition with league awards and rotating history. */
export function homeBroadcastDeck(deck = [], { now = new Date(), coveredTrade = "",week=null,seasonContext=null } = {}) {
  // Scores already own the desk above this stage. Retire old injected
  // matchup cards on refresh too, while keeping authored league stories.
  deck = deck.filter(item => item && !["myMatchup", "matchupPreview", "weekSlate"].includes(item.generator));
  const transaction=href=>{try{return new URLSearchParams(String(href||" ").split("?")[1]||"").get("tx")}catch{return null}};
  const covered=transaction(coveredTrade);
  if(covered){const filtered=deck.filter(item=>transaction(item?.href)!==covered);if(filtered.length!==deck.length)deck=filtered.filter(item=>!item.homeFeature);}
  const daily=dailyBroadcast(now,{week,seasonContext});
  const opener = {
    key: 'home:clubhouse-opener', treatment: 'announcement', homeFeature: true,
    ...daily,dailyDate:daily.date,
    body: '', dwell: 5000,
    href: null, actionLabel: '', temporal: 'none',
    background: 'default',
  };
  const stories = deck.filter(item => item && item.key !== opener.key);
  return [opener, ...broadcastEdition(stories,daily.date,{now})];
}

/** Direct entry to the same tools and saved state used by their full pages. */
export function homeLeagueTools() {
  return `<nav class="home-league-tools" aria-label="League tools">
    <a class="home-tool-card" href="#/trade"><small>DFLYZER</small><strong>Trade Board</strong><b>Build a trade <svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></b></a>
    <a class="home-tool-card" href="#/sportsbook"><small>DFL SPORTSBOOK</small><strong>The Book</strong><b>Open the book <svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></b></a>
  </nav>`;
}

/** A starter-only sample of both temperatures, without filling gaps with fake stats. */
export function homeThermalLeaders(model) {
  const seen = new Set();
  const starters = (model?.starters || []).filter(player => {
    const key = `${player.roster}:${player.id}`;
    if (player.empty || isDefensePlayer(player) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const compareName = (a, b) => String(a.name).localeCompare(String(b.name));
  const hot = starters.filter(p => playerScoreTemperature(p) === 'hot')
    .sort((a, b) => Number(b.points) - Number(a.points) || compareName(a, b));
  const cold = starters.filter(p => playerScoreTemperature(p) === 'cold')
    .sort((a, b) => Number(a.points) - Number(b.points) || compareName(a, b));
  const hotCount = Math.min(hot.length, Math.max(2, 4 - cold.length));
  return [...hot.slice(0, hotCount), ...cold.slice(0, 4 - hotCount)];
}

/** A league-wide live game does not make this member's matchup live. */
export function homeGameDayPhase(model) {
  const game = model?.games?.find(item => item.isMine);
  if (!game) return model?.completed ? { key: 'final', label: 'Final' }
    : model?.live ? { key: 'live', label: 'NFL live' } : { key: 'unknown', label: 'Status pending' };
  const sides = game.sides.map(team => ({ ...team, starters: team.starters || [] }));
  return matchupPhase(sides[0] || { starters: [] }, sides[1] || { starters: [] }, model.completed);
}

export function homeMatchupScoreState(model,weekly=null){
  const game = model?.games?.find(item => item.isMine);
  if(!game)return {kind:'loading',label:'Loading',values:[],projected:false,pending:true};
  const phase=homeGameDayPhase(model).key;
  const finished=!!model.completed||phase==='ongoing'&&game.sides.every(team=>team.known&&team.remaining===0);
  const started=game.sides.some(team=>team.score!=null&&Number.isFinite(Number(team.score))&&Number(team.score)!==0);
  const beforeKickoff=phase==='upcoming'||phase==='unknown'&&!model.completed&&model.events?.length>0&&model.events.every(event=>event.state==='upcoming');
  const forecasts = Number(weekly?.season) === Number(model.season) && Number(weekly?.week) === Number(model.week)
    ? game.sides.map(team => weekly.teams?.find(item => team.uid != null && item.sleeper_user_id != null && String(item.sleeper_user_id) === String(team.uid))) : [];
  const projected = beforeKickoff&&!started&&forecasts.length === 2
    && forecasts.every(team => team?.lineupIsSet && Number.isFinite(team.projection));
  if(projected)return {kind:'projected',label:'Projected',projected:true,pending:false,values:forecasts.map(team=>team.projection)};
  if(beforeKickoff&&!started)return {kind:'projection-pending',label:'Projected',projected:false,pending:true,values:game.sides.map(()=>null)};
  if(phase==='unknown'&&!started&&!model.completed)return {kind:'loading',label:'Scores pending',projected:false,pending:true,values:game.sides.map(()=>null)};
  return {kind:finished?'final':phase==='live'?'live':phase==='ongoing'?'progress':'points',label:finished?'Final':phase==='live'?'Live':phase==='ongoing'?'In progress':'Points',projected:false,pending:false,values:game.sides.map(team=>team.score)};
}

export function homeGameDayMatchup(model, weekly = null) {
  const game = model?.games?.find(item => item.isMine);
  if (!game) return '';
  const state=homeMatchupScoreState(model,weekly),{projected,pending}=state,scoreLabel=state.label,scoreTitle=state.kind==='points'?'Current scores':`${scoreLabel} scores`;
  const teams = game.sides.map((team, index) => {
    const row = model.standings?.find(item => Number(item.season) === Number(model.season) && String(item.sleeper_user_id) === String(team.uid));
    const known = row?.wins != null && row?.losses != null && [row.wins,row.losses].every(value => Number.isFinite(Number(value)) && Number(value) >= 0);
    const record = team.record || (known ? `${row.wins} – ${row.losses}${Number(row.ties) > 0 ? ` – ${row.ties}` : ''}` : '');
    const remaining = model.completed ? '' : Number.isInteger(team.remaining) && team.remaining >= 0
      ? `${team.remaining} left${team.live > 0 ? ` · ${team.live} playing` : ''}` : '';
    return `<span class="gameday-faceoff-team" data-gameday-team="${esc(team.roster)}">
    ${teamPortrait({ team_name: team.name, identity: team.identity }, { className: 'gameday-faceoff-mark' })}
    <span class="home-team-name"><small class="home-team-record">${esc(record)}</small><strong title="${esc(team.identity?.team_name || team.name || team.identity?.display_name)}">${esc(team.identity?.team_name || team.name || team.identity?.display_name)}</strong><small class="home-team-progress">${esc(remaining)}</small></span>
    <span class="home-team-total"${projected||pending ? '' : ` data-gameday-total-key="${esc(team.roster)}"`}><small class="sr-only">${scoreLabel}</small>${projected ? `<strong class="home-projected-total">${state.values[index].toFixed(1)}</strong>` : pending?`<strong class="home-score-pending" aria-label="${state.kind==='projection-pending'?'Projection unavailable':'Score loading'}">—</strong>`:thermalScore(team.score, 'neutral')}</span>
  </span>`;
  }).join('<i aria-hidden="true">vs</i>');
  const summary=matchupSummary(game.sides[0],game.sides[1],{completed:model.completed,memberId:model.memberId,compact:true});
  return `<p class="home-matchup-score-label sr-only">${scoreTitle} · points</p><a data-gameday-watch data-home-score-kind="${state.kind}" data-matchup-id="${esc(game.id)}" class="gameday-matchup${projected ? ' is-projected' : ''}" aria-label="${esc(`Open matchup. ${scoreTitle}. ${game.sides.map((team,index)=>`${team.identity?.team_name||team.name}: ${pending?'pending':projected?state.values[index].toFixed(1):team.score==null?'pending':Number(team.score).toFixed(2)}`).join('. ')}`)}" href="#/clubhouse?season=${esc(model.season)}&week=${esc(model.week)}&tab=matchups${game.id?'&matchup='+encodeURIComponent(game.id):''}">${teams}<span class="home-matchup-entry"><strong>Open Clubhouse <svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></strong></span><span class="sr-only">${projected||pending?'':esc(summary)+'. '}Open matchup. ${scoreTitle} in points.</span></a>`;
}

export function homeThermalBoard(model) {
  const players = homeThermalLeaders(model);
  const rows = players.map((player, index) => {
    const temperature = playerScoreTemperature(player);
    const shortName = String(player.name || '').trim().split(/\s+/);
    const name = shortName.length > 1 ? `${shortName[0][0]}. ${shortName.slice(1).join(' ')}` : player.name;
    const icon = temperature === 'hot' ? 'fire' : 'snow';
    return `<li class="gameday-player" data-gameday-row="home:${esc(`${player.roster}:${player.id}`)}">
      <span class="home-player-rank" aria-hidden="true">${index + 1}</span>
      <svg class="home-player-temperature is-${temperature}" aria-hidden="true"><use href="#i-${icon}"></use></svg>
      <button type="button" class="gameday-player-tap" data-gameday-player="${esc(player.id)}" data-player-roster="${esc(player.roster)}" aria-label="View ${esc(player.name)} game stats">
        ${playerIdentity({ ...player, name }, { detail: [player.position, player.nflTeam].filter(Boolean).join(' · ') })}
      </button>
      <span class="gameday-player-score" data-gameday-score-key="${esc(`${player.roster}:${player.id}`)}">
        ${thermalScore(player.points, temperature)}
        <small data-player-phase="${esc(player.id)}"${player.state === 'final' ? ' data-player-final' : ''}>${esc(playerScorePhase(player))}</small>
      </span>
      <svg class="home-player-chevron" aria-hidden="true"><use href="#home-ui-chevron-right"></use></svg>
      ${playerWeekDetailHtml(player)}
    </li>`;
  }).join('');
  return `<section class="home-thermal-leaders" aria-label="Player leaders">
    <header><h2 class="section-title">Player leaders</h2><button type="button" class="home-section-action home-leaders-link" data-gameday-board="all" aria-label="View all player leaders" title="View all player leaders"><span>Week ${esc(model?.week || '—')} leaders</span><svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></button></header>
    ${players.length ? `<ul class="gameday-players">${rows}</ul>` : '<p class="home-thermal-empty">No hot or cold starters yet.</p>'}
  </section>`;
}

/** Existing fact and rivalry models supply the receipts; sparse history stays honest. */
export function homeLeagueFile({ fact = null, rivalry = null, facts = [] } = {}) {
  const labels = { title: 'TITLE FILE', high: 'RECORD BOOK', low: 'ROUGH WEEKS', nailbiter: 'CLOSE CALLS', blowout: 'BIG WINS', streak: 'STREAK WATCH', volume: 'LEAGUE HISTORY' };
  const artFor = kind => kind === 'title' ? 'champion' : kind === 'low' ? 'chip-eater' : ['streak','nailbiter'].includes(kind) ? 'rivalry' : 'archive';
  const factHref = item => item.id ? `#/facts?fact=${encodeURIComponent(item.id)}` : '#/facts';
  const stories = [
    fact ? { label: 'FROM THE DFL ARCHIVE', key:fact.id,headline: fact.headline, detail: fact.detail, href: factHref(fact), art: artFor(fact.kind) }
      : { label: 'FROM THE DFL ARCHIVE', headline: 'Every season leaves receipts.', detail: 'Champions, records and the matchups we still talk about.', href: '#/history', art: 'archive' },
    rivalry ? { ...rivalry, art: 'rivalry' } : null,
  ].filter(Boolean);
  const seen = new Set(stories.map(story => story.headline));
  const kinds = new Set([fact?.kind].filter(Boolean));
  // Prefer league-wide records and different kinds of stories, then fill any
  // remaining places from real facts. Sparse archives stay sparse.
  const pool = [...facts.filter(item => !item.userIds?.length), ...facts.filter(item => item.userIds?.length)];
  for (const diverse of [true, false]) {
    for (const item of pool) {
      if (stories.length >= 4) break;
      if (!item.headline || seen.has(item.headline) || diverse && kinds.has(item.kind)) continue;
      stories.push({ label: labels[item.kind] || 'FROM THE DFL ARCHIVE', key:item.id,headline: item.headline, detail: item.detail, href: factHref(item), art: artFor(item.kind) });
      seen.add(item.headline); kinds.add(item.kind);
    }
  }
  return `<section class="home-league-file" aria-labelledby="home-league-file-title">
    <header><h2 class="section-title" id="home-league-file-title">The archive<span class="count">${stories.length}</span></h2><a class="home-section-action" href="#/history" aria-label="Explore league history" title="Explore league history"><svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></a></header>
    <nav class="home-archive-paths" aria-label="League archives"><a class="btn ghost small" href="#/clubhouse?archive=1&amp;tab=recap">Week-by-week recaps</a><a class="btn ghost small" href="#/facts?archive=weekly">This week in DFL history</a></nav>
    <div class="home-league-stories">${stories.map((story,index) => `<a class="home-league-story${index===0?' is-featured':''}"${story.key?` data-archive-key="${esc(story.key)}"`:""} href="${esc(story.href)}"><img class="home-story-art" src="assets/dfl-daily-${story.art}.webp" alt="" loading="lazy"><div><small>${esc(story.label)}</small><h3>${esc(story.headline)}</h3><p>${esc(story.detail)}</p></div><svg class="home-story-chevron" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg></a>`).join('')}</div>
  </section>`;
}

/** Section links scroll within Home without replacing the router hash. */
export function wireHomeNewspaperSections(root) {
  root.querySelectorAll('[data-home-jump]').forEach(button => button.addEventListener('click', () => {
    const selectors = { lead: '.home-broadcast', scores: '[data-home-gameday-slot]', week: '.home-week-desk', league: '.home-league-desk', archive: '[data-home-lore-slot]' };
    const target=root.querySelector(selectors[button.dataset.homeJump]),panel=target?.closest('[data-home-studio-panel]');
    if(button.dataset.homeJump==='scores')root.querySelector('[data-home-studio-tab="week"]')?.click();
    if(panel?.hidden)root.querySelector('[data-home-studio-tab="'+panel.dataset.homeStudioPanel+'"]')?.click();
    target?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }));
}
