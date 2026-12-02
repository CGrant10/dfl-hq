import {esc} from './ui.js';
import {createTradeOfferSearch} from './trade-offer-search.js';
import {readProtectedPlayers} from './trade-protected-players.js';
import {playoffOfferUrl} from './trade-playoff-link.js';
export function createPlayoffMoves(analysis,{memberId,season,weekly=null}={}){
 const search=createTradeOfferSearch({teams:analysis.teams,pool:analysis.pool});
 return {stop:()=>search.stop(),async find(teamId,race){
  const team=analysis.teams.find(t=>String(t.id)===String(teamId));if(!team)return '';
  const protectedIds=readProtectedPlayers(memberId,season,team);
  const offers=race.rules.tradesOpen?await search.run({teamId:String(team.id),intent:'fair',goal:'starter',limit:6,maxPlayers:4,shapes:[[1,1],[2,1],[1,2],[2,2]],excludedSendIds:protectedIds}):[];
  const upgrades=offers.filter(o=>o.weeklyDeltaA>.1&&o.tier==='fair').slice(0,3);
  const need=team.need||team.lowestUnit;const lineup=weekly?.teams?.find(t=>String(t.id)===String(team.id));
  const lineupUrl='#/analyzer?owner='+encodeURIComponent(team.sleeper_user_id);
  return `<section class="race-move-plan"><h3>Your next move</h3>${lineup?.swap?`<p>Start ${esc(lineup.swap.in)} over ${esc(lineup.swap.out)} · +${Number(lineup.swap.gain).toFixed(1)} projected pts.</p>`:lineup?.lineupIsSet?'<p>No clear start/sit upgrade. Keep your lineup ready.</p>':''}<p>${need?`Improve ${esc(need)} without stripping your depth.`:'Protect your starting lineup. Don’t trade just to make noise.'}</p><a class="race-action" href="${lineupUrl}">Review lineup &amp; injury cover</a>${protectedIds.length?`<small>${protectedIds.length} protected player${protectedIds.length===1?'':'s'} excluded from offers.</small>`:''}</section>
   <section class="race-trade-ideas"><header><h3>${race.rules.noTradeDeadline?'No deadline. Still time to deal.':'Trade opportunities'}</h3></header>${!race.rules.tradesOpen?'<p>Trading is closed in the current Sleeper settings.</p>':upgrades.length?upgrades.map(o=>{const other=o.other;const names=ids=>ids.map(id=>esc(analysis.pool.get(String(id))?.name||id)).join(' + ');return `<article><header><b data-ui-name title="${esc(other.team_name||other.ownerName)}">${esc(other.team_name||other.ownerName)}</b><span>Fair</span></header><div><small>Send</small><strong>${names(o.sendA)}</strong></div><div><small>Get</small><strong>${names(o.sendB)}</strong></div><footer><span>+${o.weeklyDeltaA.toFixed(1)} projected starter pts/wk</span><a href="${esc(playoffOfferUrl(team.id,{...o,partnerId:other.id}))}">Review offer</a></footer></article>`}).join(''):'<p>No fair starter upgrade cleared the depth and injury checks. Hold your core and review your lineup.</p>'}</section>
   <a class="race-action" href="#/trade?team=${encodeURIComponent(team.id)}">Open full trade search</a>`;
 }};
}
