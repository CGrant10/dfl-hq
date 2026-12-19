import {esc} from './ui.js';
import {teamPortrait} from './team-presentation.js';
import {fantasySeasonPhase} from './fantasy-season-phase.js';

export function postseasonStatus(row){
 if(row?.chipEater)return 'Chip Eater';
 return {champion:'League champion',contender:'Title contender',advanced:'Advanced',bye:'First-round bye',eliminated:'Out of the title race',bowl:'Chip Eater bowl',pending:'Awaiting bracket'}[row?.postseasonStatus]||'Awaiting bracket';
}
export function postseasonPath(row,phase){
 if(row?.postseasonStatus==='champion')return 'The trophy is yours. Talk your shit.';
 if(row?.chipEater)return 'The chip has found its owner.';
 if(row?.postseasonStatus==='advanced')return phase.round===1?'Through to the semifinals.':phase.round===2?'Next stop: Championship Week.':'Title secured.';
 if(row?.postseasonStatus==='bye')return 'You’re through to the semifinals.';
 if(row?.postseasonStatus==='contender'&&!row.currentGame&&phase.round>1)return 'Awaiting Sleeper’s next-round matchup.';
 if(row?.postseasonStatus==='contender')return phase.championship?'One win. The whole fucking league.':phase.round===2?'Win for a spot in Championship Week.':'Win for a semifinal berth.';
 if(row?.postseasonStatus==='eliminated')return 'The title run is over. Placement games are still on.';
 if(row?.postseasonStatus==='bowl')return 'The bowl decides who eats the chip.';
 return 'Sleeper has not confirmed this team’s bracket path.';
}
export function homePostseasonCard(race,owner){
 const post=race?.postseason,row=post?.rows.find(r=>r.sleeperUserId===String(owner));if(!post||!row)return '';
 const phase=post.phase,opponent=row.currentGame?.sides.find(s=>s.rosterId!==String(row.rosterId))?.team;
 const detail=post.titleAvailable?`${postseasonStatus(row)}${opponent?' · vs '+opponent.name:''}`:'Bracket unavailable · open to retry';
 return `<section class="home-playoff-race home-postseason" aria-label="${esc(phase.label)}"><a href="#/stakes?owner=${encodeURIComponent(owner)}" title="${esc(postseasonPath(row,phase))}"><span class="home-playoff-chance"><img src="assets/studio-playoff-ring.webp" width="64" height="64" alt="" aria-hidden="true"><strong>W${phase.week}</strong></span><span class="home-playoff-copy"><strong>${esc(phase.key==='complete'?'Season results':phase.championship?phase.label:'Playoffs · '+phase.roundLabel)}</strong><span data-ui-name title="${esc(detail)}">${esc(detail)}</span></span><svg class="ico-sm" aria-hidden="true"><use href="#i-chev-right"></use></svg></a></section>`;
}
function portrait(team){return team?teamPortrait({...team,team_name:team.name},{className:'postseason-avatar'}):'<span class="postseason-avatar postseason-pending" aria-hidden="true">—</span>';}
function gameMarkup(game,race,selected){
 const href=game.matchupId?`#/clubhouse?season=${race.season}&week=${game.week}&tab=matchups&matchup=${encodeURIComponent(game.matchupId)}`:null,tag=href?'a':'article';
 const label=game.title?(game.place===1?'Championship':fantasySeasonPhase(game.week).roundLabel):game.bracket==='bowl'?(game.place===1?'Chip Eater decider':'Bowl game'):game.place?`${game.place}${game.place===3?'rd':'th'} place`:'Placement game';
 return `<${tag} class="postseason-game${game.sides.some(s=>s.team?.sleeperUserId===String(selected))?' is-mine':''}"${href?` href="${esc(href)}"`:''} aria-label="${esc(label+' · '+game.sides.map(s=>s.team?.name||s.placeholder).join(' versus '))}"><header><span>${esc(label)} · W${game.week}</span><b>${game.decided?'Final':game.sides.every(s=>s.team)?game.sides.some(s=>Number(s.points)>0)?'In progress':'Matchup':'Pending'}</b></header>${game.sides.map(side=>`<div class="postseason-side${game.winner===side.rosterId?' is-winner':''}">${portrait(side.team)}<span><strong data-ui-name title="${esc(side.team?.name||side.placeholder)}">${esc(side.team?.name||side.placeholder)}</strong>${game.winner===side.rosterId?`<small>${game.place===1?game.bracket==='title'?'Champion':'Chip Eater':'Advanced'}</small>`:''}</span><b>${side.points==null?'—':side.points.toFixed(2)}</b></div>`).join('')}</${tag}>`;
}
// League-wide lead: visible even when the selected profile has no Sleeper team.
export function homePostseasonPicture(race,owner){
 const post=race?.postseason;if(!post)return '';
 const phase=post.phase,round=phase.round,mine=post.rows.find(r=>r.sleeperUserId===String(owner)),champion=post.rows.find(r=>String(r.rosterId)===post.champion);
 const games=post.games.filter(g=>g.title&&g.round===round).sort((a,b)=>Number(b.sides.some(s=>s.team?.sleeperUserId===String(owner)))-Number(a.sides.some(s=>s.team?.sleeperUserId===String(owner))));
 const alive=post.rows.filter(r=>['contender','bye','advanced','champion'].includes(r.postseasonStatus)).length;
 const href='#/stakes'+(mine?'?owner='+encodeURIComponent(owner):'');
 return `<section class="home-playoff-picture" aria-labelledby="home-playoff-title">
 <header><div><small>${race.season} · ${esc(phase.key==='complete'?'FINAL RESULTS':phase.roundLabel)}</small><h2 id="home-playoff-title">${phase.championship?'Championship Week':phase.key==='complete'?'Season results':'Playoff picture'}</h2></div><span class="home-playoff-week">W${phase.week===18?17:phase.week}</span></header>
 <ol class="home-playoff-path" aria-label="Championship path">${[1,2,3].map(n=>`<li${n===round?' aria-current="step"':''} data-round-state="${n<round?'past':n===round?'current':'next'}"><span>W${14+n}</span><strong>${esc(fantasySeasonPhase(14+n).roundLabel)}</strong></li>`).join('')}</ol>
 ${champion?`<p class="home-playoff-result"><span>League champion</span><strong data-ui-name title="${esc(champion.name)}">${esc(champion.name)}</strong></p>`:post.titleAvailable?`<p class="home-playoff-summary"><strong>${alive} teams alive</strong>${mine?`<span data-ui-name title="${esc(mine.name+' · '+postseasonStatus(mine))}">${esc(postseasonStatus(mine))}</span>`:''}</p>`:''}
 <div class="home-playoff-games">${games.map(g=>gameMarkup(g,race,owner)).join('')||`<p class="home-playoff-note" role="status">${post.titleAvailable?'Next-round matchups are awaiting Sleeper.':'Sleeper’s title bracket is unavailable. Open the bracket to retry.'}</p>`}</div>
 <details class="home-playoff-field"><summary>Every team’s status <span>${post.rows.length}</span></summary><div>${post.rows.map(t=>`<a href="#/stakes?owner=${encodeURIComponent(t.sleeperUserId)}"${t===mine?' aria-current="true"':''}>${portrait(t)}<span><strong data-ui-name title="${esc(t.name)}">${esc(t.name)}</strong><small>${esc(postseasonStatus(t))}</small></span><span aria-hidden="true">→</span></a>`).join('')}</div></details>
 <footer><a href="${esc(href)}">Full bracket <span aria-hidden="true">→</span></a><span data-home-playoff-check>${post.titleAvailable?'Live scores · official advances':'Bracket pending'}</span></footer></section>`;
}
export function postseasonMarkup(race,{owner,round=null,expanded=[]}={}){
 const post=race.postseason,phase=post.phase,row=post.rows.find(r=>r.sleeperUserId===String(owner))||post.rows[0],chosen=[1,2,3].includes(Number(round))?Number(round):phase.round;
 if(!row)return '<p class="race-empty">Current rosters unavailable.</p>';
 const selected=post.games.filter(g=>g.round===chosen),title=selected.filter(g=>g.title),placement=selected.filter(g=>g.bracket==='title'&&!g.title),bowl=post.games.filter(g=>g.bracket==='bowl'),champion=post.rows.find(r=>String(r.rosterId)===post.champion),chip=post.rows.find(r=>String(r.rosterId)===post.chipEater);
 const open=key=>expanded.includes('post:'+key)?' open':'';
 const pickerRows=[...post.rows].sort((a,b)=>Number(b.id===row.id)-Number(a.id===row.id));
 return `<header class="page-head postseason-head"><div><small>${race.season} · ${phase.key==='complete'?'FINAL':`WEEK ${phase.week}`}</small><h1>${phase.key==='complete'?'Season results':phase.championship?'Championship Week':'DFL Playoffs'}</h1></div><button type="button" class="race-refresh" data-race-refresh aria-label="Refresh playoff bracket">Refresh</button></header>
 <nav class="race-team-picker" aria-label="Choose a team">${pickerRows.map(t=>`<button type="button" data-race-owner="${esc(t.sleeperUserId)}" aria-pressed="${t.id===row.id}" title="${esc(t.name)}">${portrait(t)}<span data-ui-name>${esc(t.name)}</span></button>`).join('')}</nav>
 <section class="postseason-hero" data-postseason-hero><div><small>${esc(postseasonStatus(row))}</small><h2 data-ui-name title="${esc(row.name)}">${esc(row.name)}</h2><p>${esc(postseasonPath(row,phase))}</p></div><strong aria-label="Week ${phase.week}">W${phase.week}</strong></section>
 ${champion?`<p class="postseason-result"><span>Champion</span><strong data-ui-name title="${esc(champion.name)}">${esc(champion.name)}</strong></p>`:''}
 <nav class="postseason-rounds" role="group" aria-label="Playoff round">${[1,2,3].map(n=>`<button type="button" data-postseason-round="${n}" aria-pressed="${n===chosen}" aria-controls="postseason-games">${esc(fantasySeasonPhase(14+n).roundLabel)}<small>Week ${14+n}</small></button>`).join('')}</nav>
 <section id="postseason-games" class="postseason-games" aria-label="Title bracket · ${esc(fantasySeasonPhase(14+chosen).roundLabel)}">${title.map(g=>gameMarkup(g,race,row.sleeperUserId)).join('')||`<p class="race-empty" role="status">${post.titleAvailable?'This round is awaiting Sleeper matchups.':'The title bracket is unavailable. Refresh to retry.'}</p>`}</section>
 ${placement.length?`<details class="postseason-secondary" data-postseason-detail="placement"${open('placement')}><summary>Placement games <span>${placement.length}</span></summary><div>${placement.map(g=>gameMarkup(g,race,row.sleeperUserId)).join('')}</div></details>`:''}
 <details class="postseason-secondary" data-postseason-detail="bowl"${open('bowl')}><summary>Chip Eater bowl${chip?` <span data-ui-name>${esc(chip.name)}</span>`:''}</summary><div>${bowl.map(g=>gameMarkup(g,race,row.sleeperUserId)).join('')||'<p class="race-empty">Bowl bracket unavailable.</p>'}</div></details>
 <details class="postseason-secondary" data-postseason-detail="field"${open('field')}><summary>The field <span>${post.rows.length} teams</span></summary><div class="postseason-field">${post.rows.map(t=>`<button type="button" data-race-owner="${esc(t.sleeperUserId)}">${portrait(t)}<span><strong data-ui-name title="${esc(t.name)}">${esc(t.name)}</strong><small>${esc(postseasonStatus(t))}</small></span></button>`).join('')}</div></details>`;
}
