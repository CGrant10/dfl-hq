import {LEAGUE_CONSTITUTION as doc} from './league-constitution.js';
import {esc} from './ui.js';
import {readPageChoice} from './page-disclosure.js';

const targetLink=(target,label,query,kind='')=>`<a class="${kind}" href="#/rules?${query}" data-rule-jump="${esc(target)}">${label}</a>`;
const readingText=text=>esc(text).replace(/\$[\d,]+(?:\.\d+)?/g,value=>`<strong class="constitution-amount">${value}</strong>`);
const listItem=text=>{
 const rank=text.match(/^(Rank #\d+)( → )(.+)$/);
 return rank?`<li class="constitution-rank"><span>${esc(rank[1])}</span><span aria-hidden="true">${rank[2]}</span><strong>${esc(rank[3])}</strong></li>`:`<li>${readingText(text)}</li>`;
};
const blocks=rows=>rows.map(block=>block.type==='list'?`<ul>${block.items.map(listItem).join('')}</ul>`:block.type==='heading'?`<h5>${esc(block.text)}</h5>`:`<p>${readingText(block.text)}</p>`).join('');

export function constitutionTarget(params){
 const article=doc.articles.find(a=>a.number.toLowerCase()===String(params.get('article')||'').toLowerCase());
 const section=doc.articles.flatMap(a=>a.sections).find(s=>s.number===params.get('section'));
 return section?.id||article?.id||null;
}
export function constitutionMarkup(){
 const prefix='The DFL League ',title=doc.title.startsWith(prefix)?`<span class="constitution-league">${esc(prefix.trim())}</span> <span>${esc(doc.title.slice(prefix.length))}</span>`:esc(doc.title);
 return `<article class="constitution-document" aria-labelledby="constitution-title">
  <details class="rulebook-contents" data-page-detail="constitution-contents"><summary><span>Contents</span><small>${doc.articles.length} articles</small><svg class="ico-sm" aria-hidden="true"><use href="#i-chev-right"></use></svg></summary><nav aria-label="Constitution table of contents"><ol>${doc.articles.map(a=>`<li>${targetLink(a.id,`<b>${esc(a.number)}</b><span>${esc(a.title)}</span>`,'article='+a.number.toLowerCase(),'rulebook-toc-article')}${a.sections.length?`<ol>${a.sections.map(s=>`<li>${targetLink(s.id,`<span>${esc(s.number)}</span><span>${esc(s.title)}</span>`,'section='+s.number)}</li>`).join('')}</ol>`:''}</li>`).join('')}</ol></nav></details>
  <header class="constitution-header"><div class="constitution-masthead"><img class="constitution-seal" src="icons/dfl-logo-64.webp" srcset="icons/dfl-logo-64.webp 1x, icons/dfl-logo-512.webp 2x" width="44" height="44" alt=""><h2 id="constitution-title">${title}</h2></div><div class="constitution-edition"><span>Version <strong>${esc(doc.version)}</strong></span><span>Effective <time datetime="2025-08-08">${esc(doc.effectiveDate)}</time></span><a class="rulebook-download" href="${doc.download}" download="DFL-League-Constitution-v1.3.docx" aria-label="Download the original constitution as a Word document" title="Download original Word document (.docx)">Original</a></div></header>
  <div class="constitution-articles">${doc.articles.map(a=>`<section class="constitution-article" aria-labelledby="${a.id}"><h3 id="${a.id}" tabindex="-1" aria-label="${esc(a.heading)}"><span class="constitution-article-number" aria-hidden="true">${esc(a.number)}</span><span class="constitution-article-title"><small aria-hidden="true">Article</small><span>${esc(a.title)}</span></span></h3>${blocks(a.blocks)}${a.sections.map(s=>`<section class="constitution-section" aria-labelledby="${s.id}"><h4 id="${s.id}" tabindex="-1" aria-label="${esc(s.heading)}"><span class="constitution-clause-number" aria-hidden="true">${esc(s.number)}</span><span>${esc(s.title)}</span></h4>${blocks(s.blocks)}</section>`).join('')}</section>`).join('')}</div>
  <footer class="constitution-footer"><dl><div><dt>Prepared by</dt><dd>${esc(doc.preparedBy)}</dd></div><div><dt>Authority</dt><dd>${esc(doc.authority)}</dd></div></dl></footer>
 </article>`;
}
export function mountRulebookReader(root,{active=()=>root.isConnected}={}){
 const controller=new AbortController();
 const jump=(id,{smooth=true,updateUrl=true}={})=>{
  const target=[...root.querySelectorAll('.constitution-article h3,.constitution-section h4')].find(h=>h.id===id);if(!target||!active())return false;
  const contents=root.querySelector('.rulebook-contents');if(contents)contents.open=false;
  if(updateUrl){const section=doc.articles.flatMap(a=>a.sections).find(s=>s.id===id),article=doc.articles.find(a=>a.id===id);try{history.replaceState(history.state,'',section?'#/rules?section='+section.number:'#/rules?article='+article.number.toLowerCase())}catch{/* Reading still works if history is unavailable. */}}
  const motion=smooth&&readPageChoice('gameday-motion',['on','off'],'on')!=='off'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:motion?'smooth':'instant'});return true;
 };
 root.addEventListener('click',event=>{const link=event.target.closest('[data-rule-jump]');if(!link||event.button>0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();jump(link.dataset.ruleJump)},{signal:controller.signal});
 return {jump,stop:()=>controller.abort()};
}
