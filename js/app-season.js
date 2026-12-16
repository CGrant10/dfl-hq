import {fantasySeasonPhase} from './fantasy-season-phase.js';

const year=value=>Number.isInteger(Number(value))&&Number(value)>=2000&&Number(value)<=2200?Number(value):null;
const week=value=>Number.isInteger(Number(value))&&Number(value)>=1&&Number(value)<=18?Number(value):0;
export function leagueCalendarDate(now=new Date()){
 return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
}

/** NFL weeks reset for preseason and postseason. Only regular NFL weeks are
 * fantasy scoring weeks; the league's completed season keeps its own identity. */
export function appSeason({nfl={},league=null,draft=null,now=new Date()}={}){
 const season=year(nfl.season),leagueSeason=year(league?.season),nflWeek=week(nfl.week),type=String(nfl.season_type||'').toLowerCase();
 const regular=type==='regular'||(!type&&!!season&&!!nflWeek);
 const currentWeek=regular?nflWeek:0;
 const active=currentWeek>0&&currentWeek<=17&&(!leagueSeason||leagueSeason===season);
 const final=!!leagueSeason&&(leagueSeason<season||['complete','post_season'].includes(league?.status)||type==='post'&&leagueSeason===season||regular&&nflWeek===18&&leagueSeason===season);
 const decisionSeason=active?season:season?Math.max(season,leagueSeason||season,final&&leagueSeason?leagueSeason+1:season):leagueSeason;
 const matchingDraft=draft&&year(draft.season)===decisionSeason&&(!draft.league_id||!league?.sleeper_league_id||String(draft.league_id)===String(league.sleeper_league_id));
 const startMs=Number(draft?.start_time_ms??draft?.start_time),futureDraft=matchingDraft&&Number.isFinite(startMs)&&startMs>now.getTime();
 let key='unknown',label='League HQ';
 if(active){const phase=fantasySeasonPhase(currentWeek);key=phase.championship?'championship':phase.playoffs?(currentWeek===16?'semifinals':'playoffs'):currentWeek>=11?'playoff-push':'regular';label=phase.playoffs?phase.championship?'Championship Week':phase.roundLabel==='Semifinals'?'Semifinals':'Fantasy Playoffs':key==='playoff-push'?'Playoff push':'Regular season'}
 else if(season){
  if(matchingDraft&&['drafting','paused'].includes(draft.status)){key='draft-live';label=draft.status==='paused'?'Draft paused':'Draft night'}
  else if(type==='post'&&(!leagueSeason||leagueSeason<=season)||regular&&nflWeek===18&&(!leagueSeason||leagueSeason<=season)||final&&leagueSeason===season){key='results';label='Season results'}
  else if(matchingDraft&&draft.status!=='complete'&&(futureDraft||draft.status==='pre_draft')){key='draft-prep';label='Draft prep'}
  else if(type==='pre'){key='preseason';label='Preseason'}
  else if(type==='off'||type==='post'&&leagueSeason>season){key='offseason';label='Offseason'}
  else if(regular&&!active){key='preseason';label='Season prep'}
 }
 const resultSeason=final?leagueSeason:null;
 const labels={unknown:'Your desk',offseason:'Your offseason','draft-prep':'Draft prep','draft-live':'Draft night',preseason:'Season prep',results:'Season review','playoff-push':'Your push',playoffs:'Your playoffs',semifinals:'Your playoffs',championship:'Your playoffs',regular:'Your week'};
 return {key,label,season,leagueSeason,currentWeek:active?currentWeek:regular&&nflWeek===18?18:0,nflWeek,nflType:type,competitionActive:active,decisionSeason,resultSeason,resultsWeek:resultSeason?18:0,tabLabel:labels[key],draftAt:futureDraft?new Date(startMs).toISOString():null,draftStatus:matchingDraft?draft.status||null:null};
}

export function seasonFocus(context){
 const c=context||{},decision=c.decisionSeason?String(c.decisionSeason):'',result=c.resultSeason?String(c.resultSeason):'';
 const plans={
  offseason:{title:'Build the next contender',action:'Review keepers',href:'#/keepers',links:[['Trade board','#/trade'],['League archive','#/facts?archive=weekly']]},
  'draft-prep':{title:'Get your board ready',action:'Review keepers',href:'#/keepers',links:[['Draft & dates','#/calendar'],['Compare rosters','#/analyzer']]},
  'draft-live':{title:c.draftStatus==='paused'?'The clock is paused':'You’re on the clock',action:'Open Sleeper',href:'https://sleeper.com/',links:[['Keepers','#/keepers'],['League calendar','#/calendar']]},
  preseason:{title:'Get the roster ready',action:'Review your team',href:'#/analyzer',links:[['Trade board','#/trade'],['Keepers','#/keepers']]},
  results:{title:'The season, in the books',action:result?'View final results':'Open league archive',href:result?'#/stakes':'#/facts?archive=weekly',links:[['Season archive','#/facts?archive=weekly'],['Next season’s keepers','#/keepers']]},
  unknown:{title:'Your league, all year',action:'Open Clubhouse',href:'#/clubhouse',links:[['Trade board','#/trade'],['League calendar','#/calendar']]},
 };
 const plan=plans[c.key];return plan?{...plan,edition:c.key==='results'?result?`${result} · Final results`:'Final results':decision?`${decision} · ${c.label}`:c.label||'League HQ'}:null;
}

/** Upcoming keeper decisions must not default to last year's saved board. */
export function keeperSeasonChoices(rows=[],context=null,selected=null){
 const target=year(context?.decisionSeason),years=[...new Set([...rows.map(r=>year(r.year)).filter(Boolean),...(target?[target]:[])])].sort((a,b)=>b-a);
 return {years,selected:years.includes(Number(selected))?Number(selected):target||years[0]||null};
}
