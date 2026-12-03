import {esc} from './ui.js';
import {teamPortrait} from './team-presentation.js';
import {playerPortrait} from './player-presentation.js';
const arrow='<svg class="ico-sm" aria-hidden="true"><use href="#home-ui-arrow-right"></use></svg>';
const short=value=>String(value||'').trim();
const marks={award:'M5 4h10v5a5 5 0 0 1-10 0V4Zm0 1H2v3a4 4 0 0 0 4 4m9-7h3v3a4 4 0 0 1-4 4m-4 2v4m-4 0h8',trade:'M3 6h14m-4-4 4 4-4 4M17 14H3m4-4-4 4 4 4',result:'M3 17V9h4v8m3 0V3h4v14m3 0v-5',rivalry:'m3 3 14 14M3 17 17 3m-5 0h5v5M3 12v5h5',metric:'M3 17h14M5 13l4-5 4 2 4-7',season:'M5 2v4m10-4v4M3 8h14M3 4h14v14H3z',news:'M3 3h14v14H3zM6 6h8M6 9h8M6 12h3m3 0h2',scout:'M9 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm4 0 4 4',injury:'M7 2h6v5h5v6h-5v5H7v-5H2V7h5z'};
const mark=kind=>`<svg class="bx-brief-mark" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${marks[kind]||marks.news}"/></svg>`;
const art=src=>`<span class="bx-brief-art" aria-hidden="true"><img src="${esc(src)}" alt="" decoding="async"></span>`;
const footer=(text,detail='')=>`<span class="bx-brief-action">${detail?`<span class="bx-brief-detail">${detail}</span>`:''}<span>${esc(text)} ${arrow}</span></span>`;
const recordLabels={high:'Highest score',blowout:'Biggest beating',nailbiter:'Closest finish',streak:'Streak watch',heartbreak:'Heartbreak',rivalry:'Rivalry ledger',title:'Title history',volume:'League history',low:'Rough weeks'};
export const broadcastRecordHeading=item=>recordLabels[item.storyKind]||'From the record book';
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
 let kind=item.treatment==='event'?'event':'news',heading=item.headline||'',body='',media='',detail='',decoration='',tradeSummary='',tradeReading='',action=item.actionLabel||'Read story',href=item.href||'',tag=href?'a':'section';
 if(item.treatment==='champion'){
  kind='award';const chip=item.variant==='chip';media=art(`assets/dfl-daily-${chip?'chip-eater':'champion'}.webp`);
  const year=String(item.kicker||'').match(/\b20\d{2}\b/)?.[0];
  decoration=(year?`<span class="bx-brief-award-season" aria-hidden="true">${esc(year)}</span>`:'')+`<span class="bx-brief-poster" aria-hidden="true">${chip?'CHIP EATER':'CHAMPION'}</span>`;
  action=chip?'Wall of shame':'Title ledger';href=href||'#/history';tag='a';
 }else if(item.kind==='trade'&&item.tradeStory?.packages?.length){
  kind='trade';heading=item.tradeStory.outcome?.displayGrade||item.tradeStory.outcome?.grade||'Trade receipt';action='Receipt';
  const preview=tradePreview(item.tradeStory),two=preview.packages.length===2;
  if(preview.direction==='gets')tradeReading='. '+preview.packages.map(p=>p.teamName+' gets '+((p.players||[]).map(player=>player.name).join(', ')||'no players')).join('. ');
  body=`<div class="bx-brief-packages${two?' bx-brief-exchange':''}" style="--bx-parties:${Math.min(3,preview.packages.length)}">${preview.packages.slice(0,3).map(pkg=>`<div class="bx-brief-package"><small title="${esc(pkg.teamName)}"><span>${esc(pkg.teamName)}</span> <em>${preview.direction}</em></small>${pkg.players?.[0]?playerPortrait(pkg.players[0]):'<span class="bx-brief-package-empty" aria-hidden="true">—</span>'}<strong>${esc(pkg.players?.[0]?.name||'Trade package')}${!two&&pkg.players?.length>1?` <span>+${pkg.players.length-1}</span>`:''}</strong>${two&&pkg.players?.length>1?`<span class="bx-brief-extra">${esc(pkg.players[1].name)}${pkg.players.length>2?` <b>+${pkg.players.length-2}</b>`:''}</span>`:''}</div>`).join('')}</div>`;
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
  body=`<div class="bx-brief-scores${chart?' bx-brief-score-chart':''}">${item.sides.map((s,i)=>`<div${s.up?' class="is-winner"':''}${chart?` style="--bx-score-share:${(values[i]/total*100).toFixed(1)}%"`:''}>${s.identity?teamPortrait(s):''}<strong data-ui-name title="${esc(s.name)}">${esc(s.name)}</strong><b>${esc(s.score)}</b>${chart?'<i class="bx-brief-score-rail" aria-hidden="true"></i>':''}</div>`).join('')}</div>`;
  const scores=item.sides.map(s=>s.score===null||s.score===undefined||String(s.score).trim()===''?NaN:Number(s.score));
  if(item.kind!=='golf'&&item.temporal==='final'&&scores.every(Number.isFinite))detail=`<b>${Math.abs(scores[0]-scores[1]).toFixed(2)}</b> pt margin`;
 }else if(item.treatment==='injuries'){
  kind='injury';heading='Injury watch';tag='section';href='';action='Full injury report';
  body=`<div class="bx-brief-injuries">${(item.players||[]).slice(0,2).map(p=>`<div>${playerPortrait({...p,id:p.sleeperId||p.id})}<span><strong>${esc(p.name)}</strong>${p.position||p.nflTeam?`<small>${esc([p.position,p.nflTeam].filter(Boolean).join(' · '))}</small>`:''}</span><b>${esc(p.tag||p.availability)}</b></div>`).join('')||'<p>No injury updates available.</p>'}</div>`;
 }else if(item.storyKind==='rivalry'){
  kind='rivalry';heading=item.headline||'The rivalry';body=`<div class="bx-brief-rivals">${(item.storyNames||[]).map(n=>`<strong>${esc(n)}</strong>`).join('<span>vs</span>')}</div>${item.storySeries?`<b class="bx-brief-series" aria-label="Series ${esc(item.storySeries)}">${esc(item.storySeries)}</b>`:''}`;action='Open the ledger';
 }else if(item.kind==='season'){
  kind='season';heading=item.headline||'Seasons';media=`<strong class="bx-brief-number">${esc(item.figure)}</strong>`;body=`<p>${esc(item.subtitle)}</p>`;action='League archive';
 }else if(item.figure!=null){
  if(!item.actionLabel&&href.startsWith('#/clubhouse'))action='Matchup';
  if(item.kind==='record'){heading=broadcastRecordHeading(item);if(!item.actionLabel)action='View record';}
  else if(item.generator==='playoffPicture'&&!item.actionLabel)action='Playoff picture';
  const displayFigure=typeof item.figure==='number'&&!Number.isInteger(item.figure)?item.figure.toFixed(2):String(item.figure);
  kind='metric';media=`<div class="bx-brief-value" style="--bx-digits:${displayFigure.length}"><strong>${esc(displayFigure)}</strong>${item.figureLabel?`<small>${esc(item.figureLabel)}</small>`:''}</div>`;body=item.subtitle?`<p>${esc(short(item.subtitle))}</p>`:'';
 }else if(item.generator==='nextMove'&&item.scoutPlayer){
  kind='scout';media=`<span class="bx-brief-art">${playerPortrait(item.scoutPlayer,{size:128})}</span>`;heading=item.scoutPlayer.name;decoration=`<span class="bx-brief-scout-position" aria-hidden="true">${esc(item.scoutPlayer.position||'')}</span>`;body=`<p>${esc(short(item.subtitle||item.headline))}</p>`;action=item.scoutAction==='player'?'View player':'Open Auto Scout';
 }else{
  if(item.image)media=art(item.image);
  body=item.body||item.subtitle?`<p>${esc(short(item.body||item.subtitle))}</p>`:'';
 }
 const scene=kind==='award'?(item.variant==='chip'?'shame':'champion'):kind==='metric'&&item.kind==='record'?'record':kind;
 const backdrop=['award','result'].includes(kind)?'<img class="bx-brief-stadium" src="assets/studio-stadium-lights.webp" alt="" aria-hidden="true" decoding="async" draggable="false">':'';
 const graphic=kind==='result'?'<svg class="bx-brief-design bx-brief-field" viewBox="0 0 400 140" preserveAspectRatio="none" aria-hidden="true"><path d="M0 20h400M0 120h400M40 20v100m40-100v100m40-100v100m40-100v100m40-100v100m40-100v100m40-100v100m40-100v100m40-100v100"/><path d="M0 50h400M0 90h400" stroke-dasharray="2 18"/></svg>':kind==='rivalry'?'<img class="bx-brief-design bx-brief-helmets" src="assets/dfl-daily-rivalry.webp" alt="" aria-hidden="true" decoding="async">':kind==='metric'&&item.kind==='record'?'<img class="bx-brief-design bx-brief-archive" src="assets/dfl-daily-archive.webp" alt="" aria-hidden="true" decoding="async">':'';
 const phase=(kind==='result'||item.treatment==='event')&&['live','upcoming','final'].includes(item.temporal)&&!new RegExp(item.temporal,'i').test(item.kicker||'')?item.temporal:'';
 const title=`<h2 class="bx-head">${esc(heading)}</h2>`,content=body?`<div class="bx-brief-body">${body}</div>`:'';
 const category=item.kicker||{injury:'Player availability',season:'DFL archive',news:'League wire',event:'League calendar',metric:item.kind==='record'?'Record book':'By the numbers',scout:'Auto Scout',rivalry:'The ledger',trade:'Trade receipt',award:item.variant==='chip'?'Chip Eater':'League champion',result:'Around the league'}[kind];
 const label=kind==='trade'?heading+'. '+item.tradeStory.packages.map(p=>p.teamName+' sends '+(p.players||[]).map(player=>player.name).join(', ')).join('. ')+tradeReading+(tradeSummary?'. '+String(item.figure)+(typeof item.figure==='number'?'%':'')+' '+(item.tradeStory.balanceLabel||'value balance'):''):'';
 return `<${tag} data-bx-temporal="${esc(item.temporal||'none')}" data-bx-scene="${scene}" class="bx-slide bx-brief bx-brief-${kind}${kind==='award'&&item.variant==='chip'?' bx-brief-chip':''}${kind==='award'&&heading.length>38?' bx-brief-award-long':''}${tradeSummary?' bx-brief-rated-trade':''}${media?' bx-brief-with-art':''}"${href?` href="${esc(href)}"`:''}${kind==='scout'&&item.scoutAction==='player'&&item.scoutPlayer?.id?` data-player-card="${esc(item.scoutPlayer.id)}"`:''}${label?` aria-label="${esc(label)}"`:''}>${backdrop}${graphic}<span class="bx-kicker">${mark(kind)}${esc(category)}${phase?` <span class="bx-brief-phase">· ${esc(phase)}</span>`:''}</span>${kind==='result'?content+title:title+content}${decoration}${media}${tradeSummary}${kind==='injury'?`<button type="button" class="bx-brief-action" data-open-injury-report>${esc(action)} ${arrow}</button>`:href?footer(action,detail):''}</${tag}>`;
}
