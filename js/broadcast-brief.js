import {esc} from './ui.js';
import {team} from './nfl-teams.js';
import {accentOf} from './identity-rules.js';
import {fantasySeasonPhase} from './fantasy-season-phase.js';
const arrow='<svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg>';
const short=value=>String(value||'').trim();
const art=(src,supporting=false)=>`<span class="bx-brief-art"${supporting?' data-bx-supporting':''} aria-hidden="true"><img src="${esc(src)}" alt="" decoding="async"></span>`;
// Match the printed artwork at roster-row sizes without requesting headshots.
function helmet(player,identity=null){
 const club=team(player.nflTeam||player.team);
 const shell=identity?accentOf(identity):club?.primary||'var(--accent-fill)';
 const stripe=identity?'var(--bg)':club?.secondary||'var(--accent)';
 return `<span class="${identity?'dfl-team-mark':'dfl-player-portrait'} bx-helmet" aria-hidden="true">
  <svg viewBox="0 0 64 58" fill="none" stroke-linejoin="round" stroke-linecap="round">
   <path fill="${shell}" stroke="currentColor" stroke-width="2" d="M6 38C-2 8 24-2 43 7Q55 12 56 25L38 27 35 48 25 52 20 42Z"/>
   <path fill="${stripe}" d="M22 6Q40 7 47 24L42 25Q36 12 16 9Z"/>
   <path fill="var(--text)" opacity=".42" d="M9 32Q7 17 22 14L15 20Z"/>
   <path stroke="currentColor" stroke-width="3" d="M30 35 59 32 61 49 51 54 32 46M42 35 46 51M38 43 60 41"/>
   <circle cx="28" cy="35" r="5" fill="var(--hq-panel)" stroke="currentColor" stroke-width="2"/>
  </svg></span>`;
}
const footer=(text,detail='')=>`<span class="bx-brief-action">${detail?`<span class="bx-brief-detail">${detail}</span>`:''}<span><span class="bx-brief-action-label">${esc(text)}</span> ${arrow}</span></span>`;
const recordLabels={high:'Highest team score',blowout:'Biggest winning margin',nailbiter:'Closest winning margin',streak:'Longest winning streak',heartbreak:'Highest score in a loss',rivalry:'Rivalry history',title:'Title history',volume:'League history',low:'Lowest team score'};
export const broadcastRecordHeading=item=>recordLabels[item.storyKind]||'From the record book';
const factLabels={closest:'Closest winning margin',blowout:'Biggest winning margin',high:'Highest team score',low:'Lowest team score',streak:'Longest winning streak',skid:'Longest losing streak',total:'Total league points',average:'Average team score'};
const recordUnit=kind=>['blowout','nailbiter'].includes(kind)?'point margin':kind==='streak'?'games':['high','low','heartbreak','volume'].includes(kind)?'fantasy points':'';
export function broadcastStoryLabel(kind,item){
 if(item.generator==='postseason')return fantasySeasonPhase(item.fantasyWeek).label;
 if(kind==='award')return item.variant==='chip'?'Chip Eater':'League champion';
 if(kind==='result')return item.kind==='golf'?'Golf score':item.temporal==='final'?'Final score':item.temporal==='upcoming'?'Upcoming matchup':'Matchup score';
 return {trade:'Completed trade',injury:'Injury report',rivalry:'Rivalry history',season:'League history',scout:item.scoutAction==='player'?'Player to watch':'Trade target',metric:item.generator==='playoffPicture'||['odds','playoffs'].includes(item.kind)?'Playoff race':item.kind==='record'?'League record':item.kind==='fact'?'League history':item.kind==='fees'?'League fees':'League update',event:'League event',news:'League news'}[kind]||'DFL update';
}
// Incoming packages have already been routed by the receipt model. Match by
// roster, never by array order: a three-way trade is not a circular swap.
function tradePreview(story){
 const sent=story.packages,received=story.receivedPackages;
 const roster=p=>p.rosterId==null?'':String(p.rosterId);
 const routed=Array.isArray(received)&&received.length===sent.length
  &&new Set(sent.map(roster)).size===sent.length&&sent.every(p=>roster(p)
   &&received.filter(r=>roster(r)===roster(p)&&Array.isArray(r.players)).length===1);
 return {direction:routed?'gets':'sends',packages:routed?sent.map(p=>({...p,players:received.find(r=>roster(r)===roster(p)).players})):sent};
}
export function renderBroadcastBrief(item){
 if(!item)return '';
 let kind=item.treatment==='event'?'event':'news',heading=item.headline||'',body='',media='',illustration='',detail='',tradeSummary='',tradeReading='',action=item.actionLabel||'Read story',href=item.href||'',tag=href?'a':'section';
 if(item.treatment==='champion'){
  kind='award';const chip=item.variant==='chip';media=art(`assets/broadcast-${chip?'chip':'champion'}-ink.webp`);
  action=chip?'Shame file':'Title ledger';href=href||'#/history';tag='a';
 }else if(item.kind==='trade'&&item.tradeStory?.packages?.length){
  kind='trade';heading=item.tradeStory.outcome?.displayGrade||item.tradeStory.outcome?.grade||'Trade receipt';action='Receipt';
  const preview=tradePreview(item.tradeStory),two=preview.packages.length===2;
  if(preview.direction==='gets')tradeReading='. '+preview.packages.map(p=>p.teamName+' gets '+((p.players||[]).map(player=>player.name).join(', ')||'no players')).join('. ');
  body=`<div class="bx-brief-packages${two?' bx-brief-exchange':''}" style="--bx-parties:${Math.min(3,preview.packages.length)}">${preview.packages.slice(0,3).map(pkg=>`<div class="bx-brief-package"><small title="${esc(pkg.teamName)}"><span>${esc(pkg.teamName)}</span> <em>${preview.direction}</em></small>${pkg.players?.[0]?helmet(pkg.players[0]):'<span class="bx-brief-package-empty" aria-hidden="true">—</span>'}<strong>${esc(pkg.players?.[0]?.name||'Trade package')}${!two&&pkg.players?.length>1?` <span>+${pkg.players.length-1}</span>`:''}</strong>${two&&pkg.players?.length>1?`<span class="bx-brief-extra">${esc(pkg.players[1].name)}${pkg.players.length>2?` <b>+${pkg.players.length-2}</b>`:''}</span>`:''}</div>`).join('')}</div>`;
  if(item.tradeStory.packages.length>3)detail=`${item.tradeStory.packages.length}-team trade`;
  if(item.figure!==null&&item.figure!==undefined&&String(item.figure).trim()){
   const value=String(item.figure)+(typeof item.figure==='number'?'%':''),number=Number(value.replace(/%$/,''));
   if(Number.isFinite(number)&&number>=0&&number<=100){
    const meter=`<span class="bx-brief-balance-track" aria-hidden="true"><i style="--bx-balance:${number}%"></i></span>`;
    tradeSummary=`<span class="bx-brief-trade-balance"><b>${esc(value)}</b><small>${esc(item.tradeStory.balanceLabel||'value balance')}</small>${meter}</span>`;
   }
  }
 }else if(item.sides?.length===2){
  kind='result';action=item.kind==='golf'?'Open golf day':'View matchup';
  const values=item.sides.map(s=>s.score==null||String(s.score).trim()===''?NaN:Number(s.score)),total=values.reduce((a,b)=>a+b,0),chart=item.kind!=='golf'&&values.every(v=>Number.isFinite(v)&&v>=0)&&total>0&&item.temporal!=='upcoming';
  body=`<div class="bx-brief-scores${chart?' bx-brief-score-chart':''}">${item.sides.map((s,i)=>`<div${s.up?' class="is-winner"':''}${chart?` style="--bx-score-share:${(values[i]/total*100).toFixed(1)}%"`:''}>${s.identity?helmet(s,s.identity):''}<strong data-ui-name title="${esc(s.name)}">${esc(s.name)}</strong><b>${esc(s.score)}</b>${chart?'<i class="bx-brief-score-rail" aria-hidden="true"></i>':''}</div>`).join('')}</div>`;
  const scores=item.sides.map(s=>s.score===null||s.score===undefined||String(s.score).trim()===''?NaN:Number(s.score));
  if(item.kind!=='golf'&&item.temporal==='final'&&scores.every(Number.isFinite))detail=`<b>${Math.abs(scores[0]-scores[1]).toFixed(2)}</b> pt margin`;
 }else if(item.treatment==='injuries'){
  kind='injury';heading='Injury watch';tag='section';href='';action='Full injury report';
  body=`<div class="bx-brief-injuries">${(item.players||[]).slice(0,2).map(p=>`<div>${helmet(p)}<span><strong>${esc(p.name)}</strong>${p.position||p.nflTeam?`<small>${esc([p.position,p.nflTeam].filter(Boolean).join(' · '))}</small>`:''}</span><b>${esc(p.tag||p.availability)}</b></div>`).join('')||'<p>No injury updates available.</p>'}</div>`;
 }else if(item.storyKind==='rivalry'){
  kind='rivalry';media=art('assets/broadcast-rivalry-ink.webp',true);heading=item.headline||'The rivalry';body=`<div class="bx-brief-rivals">${(item.storyNames||[]).map(n=>`<strong>${esc(n)}</strong>`).join('<span>vs</span>')}</div>${item.storySeries?`<b class="bx-brief-series" aria-label="Series ${esc(item.storySeries)}">${esc(item.storySeries)}<small>All-time series</small></b>`:''}`;action='Open the ledger';
 }else if(item.kind==='season'){
  kind='season';illustration=art('assets/broadcast-ring-ink.webp',true);heading=item.headline||'Seasons';media=`<strong class="bx-brief-number">${esc(item.figure)}</strong>`;body=`<p>${esc(item.subtitle)}</p>`;action='League archive';
 }else if(item.figure!=null){
  if(!item.actionLabel&&href.startsWith('#/clubhouse'))action='Matchup';
  if(item.kind==='record'){heading=broadcastRecordHeading(item);if(!item.actionLabel)action='View record';}
  else if(item.kind==='fact'&&factLabels[item.storyFactId])heading=factLabels[item.storyFactId];
  else if(item.generator==='playoffPicture'&&!item.actionLabel)action='Playoff picture';
  const personalBest=item.kind==='fact'&&String(item.storyFactId).startsWith('owner-high-')&&item.storyNames?.[0];
  if(personalBest)heading='Personal best';
  const displayFigure=typeof item.figure==='number'&&!Number.isInteger(item.figure)?item.figure.toFixed(2):String(item.figure);
  const unit=item.figureLabel||(['record','fact'].includes(item.kind)?recordUnit(item.storyKind):item.generator==='playoffPicture'?'Chance to qualify':'');
  kind='metric';illustration=art(`assets/broadcast-${item.kind==='record'?'record':'ring'}-ink.webp`,true);media=`<div class="bx-brief-value" style="--bx-digits:${displayFigure.length}"><strong>${esc(displayFigure)}</strong>${unit?`<small>${esc(unit)}</small>`:''}</div>`;body=personalBest?`<p>${esc(personalBest)}</p>`:item.storyPreview||item.subtitle?`<p>${esc(short(item.storyPreview||item.subtitle))}</p>`:'';
 }else if(item.generator==='nextMove'&&item.scoutPlayer){
  kind='scout';media=art(item.scoutPlayer.position==='QB'?'assets/studio-hero-ink.webp':'assets/broadcast-runner-ink.webp');heading=item.scoutPlayer.name;body=`<p>${esc(short(item.subtitle||item.headline))}</p>`;action=item.scoutAction==='player'?'View player':'Open Auto Scout';
 }else{
  media=art(`assets/broadcast-${kind==='event'?'record':'press'}-ink.webp`);
  body=item.body||item.subtitle?`<p>${esc(short(item.body||item.subtitle))}</p>`:'';
 }
 const scene=kind==='award'?(item.variant==='chip'?'shame':'champion'):kind==='metric'&&item.kind==='record'?'record':kind;
 const backdrop='<img class="bx-brief-stadium" src="assets/broadcast-field.svg" alt="" aria-hidden="true" decoding="async" draggable="false">';
 const phase=(kind==='result'||item.treatment==='event')&&['live','upcoming','final'].includes(item.temporal)&&!broadcastStoryLabel(kind,item).toLowerCase().includes(item.temporal)?item.temporal:'';
 const title=`<h2 class="bx-head">${esc(heading)}</h2>`,content=body?`<div class="bx-brief-body">${body}</div>`:'';
 const category=broadcastStoryLabel(kind,item),sourceYear=String(item.storySeason||item.kicker||'').match(/\b20\d{2}\b/)?.[0],year=sourceYear&&(!String(item.storyPreview||item.subtitle||'').includes(sourceYear)||String(item.storyFactId).startsWith('owner-high-'))?sourceYear:'',week=String(item.kicker||'').match(/\bweek\s+(\d{1,2})\b/i)?.[1];
 const context=[year,week?`Week ${week}`:null].filter(Boolean).join(' · ');
 const source=!context&&['news','event'].includes(kind)&&item.kicker&&item.kicker.toLowerCase()!==category.toLowerCase()?item.kicker:'';
 const label=kind==='trade'?heading+'. '+item.tradeStory.packages.map(p=>p.teamName+' sends '+(p.players||[]).map(player=>player.name).join(', ')).join('. ')+tradeReading+(tradeSummary?'. '+String(item.figure)+(typeof item.figure==='number'?'%':'')+' '+(item.tradeStory.balanceLabel||'value balance'):''):'';
 return `<${tag} data-bx-art-edition data-bx-temporal="${esc(item.temporal||'none')}" data-bx-scene="${scene}" class="bx-slide bx-brief bx-brief-${kind}${kind==='award'&&item.variant==='chip'?' bx-brief-chip':''}${kind==='award'&&heading.length>38?' bx-brief-award-long':''}${tradeSummary?' bx-brief-rated-trade':''}${media||illustration?' bx-brief-with-art':''}"${href?` href="${esc(href)}"`:''}${kind==='scout'&&item.scoutAction==='player'&&item.scoutPlayer?.id?` data-player-card="${esc(item.scoutPlayer.id)}"`:''}${label?` aria-label="${esc(label)}"`:''}>${backdrop}<span class="bx-kicker"><strong>${esc(category)}</strong>${context||source?`<span class="bx-brief-context">${esc(context||source)}</span>`:''}${phase?` <span class="bx-brief-phase">· ${esc(phase)}</span>`:''}</span>${kind==='result'?content+title:title+content}${media}${illustration}${tradeSummary}${kind==='injury'?`<button type="button" class="bx-brief-action" data-open-injury-report>${esc(action)} ${arrow}</button>`:href?footer(action,detail):''}</${tag}>`;
}
