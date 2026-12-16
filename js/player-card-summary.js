import {playerGameGroups} from './player-game-model.js';
import {esc} from './ui.js';

const finite=value=>(typeof value==='number'||typeof value==='string'&&value.trim()!=='')&&Number.isFinite(Number(value))?Number(value):null;
export function playerSeasonAverage(bundle,id){
 const stats=bundle?.data?.[String(id)],games=finite(stats?.gp),points=finite(stats?.pts_ppr);
 return games>0&&points!==null?{value:points/games,games,stale:!!bundle.stale}:null;
}
export function playerGameHeadline(game,position){
 if(!game||game.state==='Yet to play')return '';
 const stats=new Map(playerGameGroups(game).flatMap(group=>group.items.map(item=>[item.key,item.value])));
 const fields={QB:[['pass_yd','pass yd'],['pass_td','pass TD'],['pass_int','INT'],['rush_yd','rush yd']],RB:[['rush_yd','rush yd'],['rec','rec'],['rec_yd','rec yd']],WR:[['rec','rec'],['rec_yd','yd']],TE:[['rec','rec'],['rec_yd','yd']],K:[['fgm','FG'],['xpm','XP']],DEF:[['sack','sacks'],['int','INT'],['pts_allow','allowed']]};
 const parts=(fields[position]||[]).flatMap(([key,label])=>stats.has(key)?[`${stats.get(key)} ${label}`]:[]);
 if(['RB','WR','TE'].includes(position)){
  const td=['rec_td','rush_td'].reduce((total,key)=>total+(stats.get(key)||0),0);if(td)parts.push(`${td} TD`);
 }
 return parts.join(' · ');
}
export function playerAverageMarkup(average){
 return `<span class="player-card-season-average"${average?'':' hidden'}>${average?`<strong>${esc(average.value.toFixed(1))}</strong><small>Season PPR/g${average.stale?' · cached':''}</small>`:'<strong>—</strong><small>Season PPR/g</small>'}</span>`;
}

export function playerRecentAverage(model={}){
 const week=Number(model.week),rows=(model.recent||[]).filter(row=>Number(row.week)>0&&(Number(row.week)<week||Number(row.week)===week&&model.state==='final')&&finite(row.points)!==null&&finite(row.rawStats?.gp)>0).sort((a,b)=>Number(b.week)-Number(a.week)).slice(0,3);
 return rows.length?{value:rows.reduce((sum,row)=>sum+Number(row.points),0)/rows.length,games:rows.length,stale:rows.some(row=>row.stale)}:null;
}
export function playerRecentAverageMarkup(model){
 const average=playerRecentAverage(model);
 return average?`<span class="player-card-recent-average" aria-label="${average.value.toFixed(1)} PPR points per game over the last ${average.games} completed game${average.games===1?'':'s'}${average.stale?', using saved stats':''}"><strong>${average.value.toFixed(1)}</strong><small>${average.games===1?'Last game':`Last ${average.games} games`}</small></span>`:'';
}

export function playerAvailabilityMarkup(injury={}){
 const tag=String(injury.tag||'').trim(),availability=String(injury.availability||'').trim(),body=String(injury.body||'').trim(),detail=/^(latest sleeper tag|no injury tag in sleeper|available)$/i.test(availability)?'':availability;
 if(!detail&&!body&&/^(healthy|available|no tag|none)?$/i.test(tag))return '';
 const tone=/out|ir|pup|doubt|^(o|d)$/i.test(tag)?'out':/question|^q$/i.test(tag)?'questionable':'neutral';
 return `<div class="player-card-availability" data-availability="${tone}"><b>${esc(tag||'Update')}</b><span>${esc(detail)}</span>${body&&body!==availability?`<details class="player-injury-report"><summary>Injury report</summary><p>${esc(body)}</p></details>`:''}</div>`;
}

export function playerPeriodLabel(model){
 const week=Number(model?.week),state={live:'Live',final:'Final',upcoming:'Yet to play',unknown:'Status pending'}[model?.state]||'Recorded stats';
 if(Number.isInteger(week)&&week>=1&&week<=18)return `${state} · Week ${week}`;
 return [model?.season?String(model.season):'',model?.seasonContext?.label||'Season stats'].filter(Boolean).join(' · ');
}
