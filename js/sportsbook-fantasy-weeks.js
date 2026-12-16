// The league clock and the week attached to a playable market are different facts.
import {fantasySeasonPhase} from './fantasy-season-phase.js';
export function sportsbookWeekCaption(state={}){
 if(state.seasonContext&&!state.seasonContext.competitionActive)return `${state.seasonContext.label} · NFL & fantasy`;
 const season=Number(state.season),week=Number(state.week);
 const phase=fantasySeasonPhase(week);
 return season>=2010&&week>=1&&week<=18?phase.playoffs?`${phase.roundLabel} · Week ${week} · ${season}`:`Week ${week} · ${season} · NFL & fantasy`:'NFL & fantasy lines';
}
export function fantasyWeekGroups(markets=[],state={}){
 const groups=new Map(),season=Number(state.season),week=Number(state.week);
 for(const market of markets){
  const key=String(market.auto_key||'').match(/^matchup:(\d+):(\d+):/);if(!key)continue;
  const id=`${key[1]}:${key[2]}`,group=groups.get(id)||{season:Number(key[1]),week:Number(key[2]),markets:[]};group.markets.push(market);groups.set(id,group);
 }
 const upcoming=group=>group.markets.some(m=>m.status==='open'&&(!m.closes_at||Date.parse(m.closes_at)>(state.now||Date.now())));
 for(const group of groups.values())group.period=state.seasonContext&&!state.seasonContext.competitionActive?(group.season<=Number(state.seasonContext.resultSeason)?'previous':group.season>=Number(state.seasonContext.decisionSeason)&&upcoming(group)?'upcoming':'previous'):group.season===season&&group.week===week?'current':season>=2010&&week>=1?(group.season>season||group.season===season&&group.week>week?'upcoming':'previous'):'unknown';
 const order={current:0,upcoming:1,previous:2,unknown:3};
 return [...groups.values()].sort((a,b)=>order[a.period]-order[b.period]||(a.period==='previous'?b.season-a.season||b.week-a.week:a.season-b.season||a.week-b.week));
}
