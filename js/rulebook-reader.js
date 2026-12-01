import {LEAGUE_CONSTITUTION as doc} from './league-constitution.js';
import {esc} from './ui.js';
import {readPageChoice} from './page-disclosure.js';
import {CONSTITUTION_SOURCE_EDITION as edition,CONSTITUTION_AMENDMENTS as amendments,revisionsFor,rulebookDate} from './constitution-revisions.js';

const icon=name=>`<svg class="ico-sm" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
const seal=(size,kind='')=>`<img class="constitution-seal ${kind}" src="icons/dfl-logo-512.webp" width="${size}" height="${size}" alt="">`;
const time=iso=>`<time datetime="${esc(iso)}">${esc(rulebookDate(iso))}</time>`;
const targetLink=(target,label,query,kind='')=>`<a class="${kind}" href="#/rules?${query}" data-rule-jump="${esc(target)}">${label}</a>`;
const readingText=text=>esc(text).replace(/\$[\d,]+(?:\.\d+)?/g,value=>`<strong class="constitution-amount">${value}</strong>`);
const listItem=text=>{
 const rank=text.match(/^(Rank #\d+)( → )(.+)$/);
 return rank?`<li class="constitution-rank"><span>${esc(rank[1])}</span><span aria-hidden="true">${rank[2]}</span><strong>${esc(rank[3])}</strong></li>`:`<li>${readingText(text)}</li>`;
};
const blocks=rows=>rows.map(block=>block.type==='list'?`<ul>${block.items.map(listItem).join('')}</ul>`:block.type==='heading'?`<h5>${esc(block.text)}</h5>`:`<p>${readingText(block.text)}</p>`).join('');
const sourceLink=label=>`<a class="rulebook-download" href="${doc.download}" download="DFL-League-Constitution-v1.3.docx" aria-label="Download the original constitution as a Word document">${label}</a>`;
const groupById=id=>doc.articles.flatMap(a=>[a,...a.sections]).find(group=>group.id===id);
function amendmentEntry(row,{previous=false}={}){
 return `<li><div class="book-history-date">Revised ${time(row.revisedOn)} <span>· v${esc(row.version)}</span></div><p>${esc(row.summary)}</p><div class="book-effective">Effective ${time(row.effectiveOn)}</div>${previous?`<details class="book-previous-wording"><summary>Previous wording</summary><div><h5>${esc(row.previous.heading)}</h5>${blocks(row.previous.blocks)}</div></details>`:targetLink(row.targetId,esc(groupById(row.targetId)?.heading||row.targetId),row.targetId.startsWith('section-')?'section='+row.targetId.slice(8).replace('-','.'):'article='+row.targetId.slice(8))}</li>`;
}
function sectionHistory(group){
 const rows=revisionsFor(group.id),latest=rows[0];
 return `<details class="book-section-history"><summary>${latest?`<span>Revised ${time(latest.revisedOn)}</span>`:'<span>Section history</span>'}<span class="book-history-label">${icon('calendar-line')}</span></summary><div><ol>${rows.map(row=>amendmentEntry(row,{previous:true})).join('')}<li><div class="book-history-date">Source edition · ${time(edition.effectiveOn)}</div><p>Version ${esc(edition.version)}${rows.length?'':' · No recorded amendments.'}</p></li></ol></div></details>`;
}
export function constitutionTarget(params){
 const article=doc.articles.find(a=>a.number.toLowerCase()===String(params.get('article')||'').toLowerCase());
 const section=doc.articles.flatMap(a=>a.sections).find(s=>s.number===params.get('section'));
 return section?.id||article?.id||null;
}
export function constitutionMarkup(){
 return `<article class="constitution-document" aria-label="${esc(doc.title)}" data-book-mode="cover">
  <section class="book-cover-view" aria-labelledby="constitution-title">
   <div class="book-cover"><div class="book-cover-inner"><p class="book-cover-league">The DFL League</p>${seal(112,'book-cover-seal')}<h2 id="constitution-title" aria-label="Official Rule Book">Official<br>Rule<br>Book</h2><p class="book-cover-subtitle">Constitution &amp; Official Guidelines</p><div class="book-cover-edition"><strong>Version ${esc(doc.version)}</strong><span>Effective ${esc(doc.effectiveDate)}</span></div><p class="book-cover-office">${esc(doc.preparedBy)}</p></div></div>
   <button type="button" class="book-open" data-book-open>Open rule book ${icon('chev-right')}</button>
   <div class="book-cover-actions"><button type="button" data-book-contents>${icon('rules-line')} Contents</button><button type="button" data-book-amendments>${icon('calendar-line')} Amendments</button></div>
  </section>
  <section class="book-reader" aria-label="Constitution reader" hidden>
   <header class="book-running-head"><span>DFL · Official Rule Book</span><span>v${esc(doc.version)}</span></header>
   <div class="book-reader-tools">
    <details class="rulebook-contents"><summary>${icon('rules-line')}<span>Contents</span>${icon('chev-right')}</summary><nav aria-label="Constitution table of contents"><button type="button" data-book-read-all>Read all articles</button><ol>${doc.articles.map(a=>`<li>${targetLink(a.id,`<b>${esc(a.number)}</b><span>${esc(a.title)}</span>`,'article='+a.number.toLowerCase(),'rulebook-toc-article')}${a.sections.length?`<ol>${a.sections.map(s=>`<li>${targetLink(s.id,`<span>${esc(s.number)}</span><span>${esc(s.title)}</span>`,'section='+s.number)}</li>`).join('')}</ol>`:''}</li>`).join('')}</ol></nav></details>
    <details class="book-amendments"><summary>${icon('calendar-line')}<span>Amendments</span></summary><div class="book-amendments-body"><h2 tabindex="-1">Amendment register</h2>${amendments.length?'':'<p>No recorded amendments.</p>'}<ol>${amendments.slice().reverse().map(row=>amendmentEntry(row)).join('')}<li><strong>Source edition v${esc(edition.version)}</strong><p>Effective ${time(edition.effectiveOn)}</p>${sourceLink('Original Word document')}</li></ol><dl><div><dt>Prepared by</dt><dd>${esc(doc.preparedBy)}</dd></div><div><dt>Authority</dt><dd>${esc(doc.authority)}</dd></div></dl></div></details>
   </div>
   <div class="book-reading-layout"><div class="constitution-articles">${doc.articles.map(a=>`<section class="constitution-article" aria-labelledby="${a.id}"><h3 id="${a.id}" tabindex="-1" aria-label="${esc(a.heading)}"><span class="constitution-article-number" aria-hidden="true">${esc(a.number)}</span><span class="constitution-article-title"><small aria-hidden="true">Article ${esc(a.number)}</small><span>${esc(a.title)}</span><em>Source edition · ${time(edition.effectiveOn)}</em></span></h3>${blocks(a.blocks)}${revisionsFor(a.id).length?sectionHistory(a):''}${a.sections.map(s=>`<section class="constitution-section" aria-labelledby="${s.id}"><h4 id="${s.id}" tabindex="-1" aria-label="${esc(s.heading)}"><span class="constitution-clause-number" aria-hidden="true">${esc(s.number)}</span><span>${esc(s.title)}</span></h4>${blocks(s.blocks)}${sectionHistory(s)}</section>`).join('')}</section>`).join('')}</div>
   <nav class="book-chapter-tabs" aria-label="Rule Book articles">${doc.articles.map(a=>`<a href="#/rules?article=${a.number.toLowerCase()}" data-book-chapter="${a.id}" aria-label="${esc(a.heading)}">${esc(a.number)}</a>`).join('')}</nav></div>
   <footer class="constitution-footer book-folio"><button type="button" data-book-prev aria-label="Previous article">${icon('chev-left')}</button><div><span>${esc(doc.preparedBy)}</span><b data-book-folio>01 / 09</b></div><button type="button" data-book-next aria-label="Next article">${icon('chev-right')}</button></footer>
   <div class="book-reader-source">${sourceLink('Original document')}<button type="button" data-book-cover>Close book</button></div>
  </section>
 </article>`;
}
export function mountRulebookReader(root,{active=()=>root.isConnected,initial={},onChange=_state=>{}}={}){
 const controller=new AbortController(),book=root.querySelector('.constitution-document');
 let state={mode:initial.mode==='reader'?'reader':'cover',articleId:doc.articles.some(a=>a.id===initial.articleId)?initial.articleId:doc.articles[0].id,all:initial.all===true},animation=null;
 const motion=()=>readPageChoice('gameday-motion',['on','off'],'on')!=='off'&&document.documentElement.dataset.uiMotion!=='off'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const paint=({animate=false}={})=>{
  if(!active())return;animation?.cancel();book.dataset.bookMode=state.mode;book.dataset.bookAll=String(state.all);
  root.querySelector('.book-cover-view').hidden=state.mode!=='cover';root.querySelector('.book-reader').hidden=state.mode!=='reader';
  const index=doc.articles.findIndex(a=>a.id===state.articleId);
  for(const a of root.querySelectorAll('.constitution-article'))a.hidden=!state.all&&a.getAttribute('aria-labelledby')!==state.articleId;
  for(const a of root.querySelectorAll('[data-book-chapter]')){const on=a.dataset.bookChapter===state.articleId&&!state.all;if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
  root.querySelector('[data-book-folio]').textContent=state.all?'I–IX':`${String(index+1).padStart(2,'0')} / ${String(doc.articles.length).padStart(2,'0')}`;
  root.querySelector('[data-book-prev]').disabled=state.all||index===0;root.querySelector('[data-book-next]').disabled=state.all||index===doc.articles.length-1;
  if(animate&&motion())animation=(state.mode==='cover'?root.querySelector('.book-cover-view'):root.querySelector('.constitution-articles')).animate?.([{opacity:.35,transform:'translateX(8px)'},{opacity:1,transform:'translateX(0)'}],{duration:190,easing:'cubic-bezier(.2,.7,.2,1)'});
  onChange({...state});
 };
 const closeIndexes=()=>{for(const e of root.querySelectorAll('.rulebook-contents,.book-amendments'))e.open=false};
 const setUrl=value=>{try{history.replaceState(history.state,'',value)}catch{/* Reading remains available without history. */}};
 const jump=(id,{smooth=true,updateUrl=true}={})=>{
  const article=doc.articles.find(a=>a.id===id||a.sections.some(s=>s.id===id)),target=article&&root.querySelector('#'+id);if(!target||!active())return false;
  const changed=state.mode!=='reader'||state.articleId!==article.id;state={...state,mode:'reader',articleId:article.id};closeIndexes();paint({animate:changed});
  if(updateUrl){const section=article.sections.find(s=>s.id===id);setUrl(section?'#/rules?section='+section.number:'#/rules?article='+article.number.toLowerCase())}
  target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:smooth&&!changed&&motion()?'smooth':'instant'});return true;
 };
 const openBook=()=>{const opened=jump(state.articleId,{smooth:false});if(opened)root.querySelector('.book-reader').scrollIntoView({block:'start',behavior:'instant'});return opened};
 const openIndex=name=>{if(state.mode==='cover')openBook();closeIndexes();const details=root.querySelector(name);details.open=true;details.querySelector('summary').focus({preventScroll:true});details.scrollIntoView({block:'start',behavior:'instant'})};
 root.addEventListener('click',event=>{
  const summary=event.target.closest('.book-reader-tools summary');if(summary){const details=summary.parentElement;if(!details.open)for(const other of root.querySelectorAll('.rulebook-contents,.book-amendments'))if(other!==details)other.open=false;return}
  const link=event.target.closest('[data-rule-jump],[data-book-chapter]');if(link){if(event.button>0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();state.all=false;jump(link.dataset.ruleJump||link.dataset.bookChapter);return}
  if(event.target.closest('[data-book-open]')){openBook();return}
  if(event.target.closest('[data-book-contents]')){openIndex('.rulebook-contents');return}
  if(event.target.closest('[data-book-amendments]')){openIndex('.book-amendments');return}
  if(event.target.closest('[data-book-cover]')){state={...state,mode:'cover',all:false};closeIndexes();setUrl('#/rules');paint({animate:true});const title=root.querySelector('#constitution-title');title.tabIndex=-1;title.focus({preventScroll:true});root.querySelector('.book-cover-view').scrollIntoView({block:'start',behavior:'instant'});return}
  if(event.target.closest('[data-book-read-all]')){state={...state,mode:'reader',all:true};closeIndexes();paint();setUrl('#/rules?reading=all');const title=root.querySelector('.constitution-article h3');title.focus({preventScroll:true});title.scrollIntoView({block:'start',behavior:'instant'});return}
  const step=event.target.closest('[data-book-prev],[data-book-next]');if(step){const i=doc.articles.findIndex(a=>a.id===state.articleId),a=doc.articles[i+(step.hasAttribute('data-book-next')?1:-1)];if(a)jump(a.id,{smooth:false})}
 },{signal:controller.signal});

 paint();return {jump,state:()=>({...state}),stop:()=>{animation?.cancel();controller.abort()}};
}
