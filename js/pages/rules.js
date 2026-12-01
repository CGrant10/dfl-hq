import {pageEntry,visitMemoryName,readViewMemory,writeViewMemory} from '../view-memory.js';
import {getMemberId} from '../members.js';
import {constitutionMarkup,constitutionTarget,mountRulebookReader} from '../rulebook-reader.js';
// The supplied constitution is a bundled, read-only document. Previous editable
// notes remain available separately, without blocking reading on a database call.

import { db } from "../supabase.js";
import { esc, empty, groupBy } from "../ui.js";
import { addControl, editControls, wireInline, canEdit, visible, hiddenClass } from "../inline.js";

// Only used as a fallback and for prettifying unknown keys.
export const DEFAULT_LABELS = {
  scoring: "Scoring", keeper: "Keepers", trade: "Trades",
  waiver: "Waivers", playoff: "Playoffs", general: "General",
};

let generation=0,stopReader=()=>{};
export function leave(){generation++;stopReader();stopReader=()=>{}}

export function render(view){
  leave();const token=generation,active=()=>token===generation&&view.isConnected;
  const member=getMemberId(),memoryKey=visitMemoryName(view,'rulebook'),entry=pageEntry(view,'rulebook');
  const saved=entry==='fresh'?null:readViewMemory(member,memoryKey),params=new URLSearchParams(location.hash.split('?')[1]||'');
  const target=constitutionTarget(params);
  let panel=target?'constitution':params.get('view')==='previous'||params.has('category')?'previous':saved?.panel==='previous'?'previous':'constitution';
  let activeTab=params.get('category')||saved?.category||null,byCat=new Map(),categories=[],loaded=false,pending=false;
  let reading=saved?.reading||{};
  if(target)reading={...reading,mode:'reader',articleId:target.startsWith('article-')?target:'article-'+docArticle(target),all:false};
  if(params.get('reading')==='all')reading={mode:'reader',all:true};
  const remember=()=>writeViewMemory(member,memoryKey,{panel,category:activeTab,reading});
  view.innerHTML=`<div class="rulebook-page"><h1 class="sr-only">Rule Book</h1>
    <div id="rulebook-constitution" role="tabpanel" aria-labelledby="rulebook-tab-constitution">${constitutionMarkup()}</div>
    <div id="rulebook-previous" class="rulebook-previous" role="tabpanel" aria-labelledby="rulebook-tab-previous" hidden><header class="page-head utility-head"><h2>Previous rules</h2></header><div data-rulebook-previous></div></div>
    <div class="tabs rulebook-switch" id="rulebook-tabs" data-ui-tabs role="tablist" aria-label="Rule Book documents"><button type="button" id="rulebook-tab-constitution" data-rulebook-tab="constitution" role="tab" aria-controls="rulebook-constitution">Official book</button><button type="button" id="rulebook-tab-previous" data-rulebook-tab="previous" role="tab" aria-controls="rulebook-previous">Previous rules</button></div></div>`;
  const reader=mountRulebookReader(view,{active,initial:reading,onChange:next=>{reading=next;remember()}});stopReader=reader.stop;
  const previous=view.querySelector('[data-rulebook-previous]');
  const paintCategory=()=>{
    const body=previous.querySelector('#rule-body');if(!body)return;
    const rows=byCat.get(activeTab)||[],nextOrder=rows.reduce((n,r)=>Math.max(n,Number(r.sort_order)||0),0)+1;
    const keeper=/keeper/i.test(activeTab||'');
    body.innerHTML=(keeper?'<p class="rulebook-current-policy"><a href="#/rules?article=ii" data-rulebook-current>Current keeper policy → Article II</a></p>':'')+section(rows)+(canEdit()?`<div class="row-end">${addControl("rules","Add rule",{category:activeTab,sort_order:nextOrder})}</div>`:'');
    for(const button of previous.querySelectorAll('[data-cat]')){const on=button.dataset.cat===activeTab;button.classList.toggle('on',on);button.setAttribute('aria-selected',String(on));button.tabIndex=on?0:-1;if(on)body.setAttribute('aria-labelledby',button.id)}
    remember();
  };
  const loadPrevious=async()=>{
    if(loaded||pending||!active())return;pending=true;
    previous.innerHTML='<p role="status">Loading previous rules…</p>';
    try{
      const [rulesRes,catsRes]=await Promise.all([db().from('rules').select('*').order('sort_order',{ascending:true}),db().from('rule_categories').select('*').order('sort_order',{ascending:true})]);
      if(!active())return;if(rulesRes.error)throw rulesRes.error;
      byCat=groupBy(rulesRes.data||[],'category');categories=buildTabs(catsRes.data,byCat);loaded=true;
      if(!categories.length){previous.innerHTML=empty('No previous rules.');return}
      if(!categories.some(c=>c.key===activeTab))activeTab=categories[0].key;
      previous.innerHTML=`<div id="rules-wrap"><div class="tabs" id="rule-tabs" data-ui-tabs role="tablist" aria-label="Previous rule categories">${categories.map((c,i)=>`<button type="button" id="rule-category-${i}" data-cat="${esc(c.key)}" role="tab" aria-controls="rule-body">${esc(c.label)}${byCat.get(c.key)?.length?`<span class="tabcount">${byCat.get(c.key).length}</span>`:''}</button>`).join('')}</div><div id="rule-body" role="tabpanel"></div></div>`;
      wireInline(previous.querySelector('#rules-wrap'),()=>{loaded=false;void loadPrevious()});paintCategory();
    }catch(error){if(active())previous.innerHTML='<p role="status">Previous rules are unavailable.</p><button type="button" class="btn ghost" data-rulebook-retry>Retry</button>';}
    finally{pending=false}
  };
  const showPanel=(key,{updateUrl=false}={})=>{
    panel=key;for(const button of view.querySelectorAll('[data-rulebook-tab]')){const on=button.dataset.rulebookTab===key;button.setAttribute('aria-selected',String(on));button.tabIndex=on?0:-1;view.querySelector('#'+button.getAttribute('aria-controls')).hidden=!on}
    if(updateUrl){const next=new URLSearchParams();if(key==='previous'){next.set('view','previous');if(activeTab)next.set('category',activeTab)}try{history.replaceState(history.state,'','#/rules'+(next.size?'?'+next:''))}catch{}}
    remember();if(key==='previous')void loadPrevious();
  };
  const lifecycle=new AbortController(),stop=stopReader;stopReader=()=>{lifecycle.abort();stop()};
  view.addEventListener('click',event=>{
    const main=event.target.closest('[data-rulebook-tab]');if(main){showPanel(main.dataset.rulebookTab,{updateUrl:true});return}
    const category=event.target.closest('[data-cat]');if(category){activeTab=category.dataset.cat;paintCategory();showPanel('previous',{updateUrl:true});return}
    if(event.target.closest('[data-rulebook-retry]')){void loadPrevious();return}
    if(event.target.closest('[data-rulebook-current]')){event.preventDefault();showPanel('constitution');reader.jump('article-ii')}
  },{signal:lifecycle.signal});
  view.addEventListener('keydown',event=>{
    const button=event.target.closest('[role="tab"]');if(!button||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    const tabs=[...button.closest('[role="tablist"]').querySelectorAll('[role="tab"]')],i=tabs.indexOf(button);event.preventDefault();
    const next=tabs[event.key==='Home'?0:event.key==='End'?tabs.length-1:(i+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];next.click();next.focus({preventScroll:true});
  },{signal:lifecycle.signal});
  showPanel(panel);
  if(target&&entry==='fresh')reader.jump(target,{smooth:false,updateUrl:false});
  if(target&&entry==='fresh'){const heading=view.querySelector('#'+target);heading.setAttribute('data-route-focus','')}
}

function docArticle(target){return ['i','ii','iii','iv','v','vi','vii','viii','ix'][Number(target.split('-')[1])-1]||'i'}

/**
 * The tab list: the configured categories first, then any category that
 * rules are actually filed under but which has no row. That second part
 * matters - deleting a tab must never make its rules vanish silently.
 */
function buildTabs(configured, byCat) {
  const tabs = (configured || []).map((c) => ({ key: c.key, label: c.label }));
  const known = new Set(tabs.map((t) => t.key));

  for (const key of byCat.keys()) {
    if (!key || known.has(key)) continue;
    tabs.push({ key, label: DEFAULT_LABELS[key] || prettify(key), orphan: true });
  }
  return tabs;
}

function prettify(key) {
  return String(key).replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * The whole section as one card, rules separated by hairlines.
 *
 * A card per rule meant a lot of border and padding between two lines of
 * text, so a seven-rule section scrolled for pages. Grouped like this the
 * section reads as one document, which is what it is.
 */
function section(allRows) {
  const rows = visible("rules", allRows);
  if (!rows.length) return empty("Nothing written for this section yet.");
  return `<div class="card rulecard">
    ${rows.map((r) => `
      <article class="rule ${hiddenClass("rules", r)}">
        ${r.title ? `<h3 class="rule-title">${esc(r.title)}</h3>` : ""}
        <div class="rule-text">${esc(r.content)}</div>
        ${editControls("rules", r, { compact: true })}
      </article>`).join("")}
  </div>`;
}
