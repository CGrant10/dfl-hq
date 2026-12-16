import {esc} from './ui.js';
import {seasonFocus} from './app-season.js';
export function seasonFocusMarkup(context,{compact=false}={}){
 const arrow='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';
 const focus=seasonFocus(context);if(!focus)return '';
 const date=context?.draftAt?new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(context.draftAt)):'';
 return `<section class="season-focus${compact?' is-compact':''}" data-season-focus="${esc(context?.key||'unknown')}" aria-label="${esc(context?.label||'League HQ')}"><div><small>${esc(focus.edition)}${date?' · '+esc(date)+' CT':''}</small><h2>${esc(focus.title)}</h2></div><a class="btn primary" href="${esc(focus.href)}">${esc(focus.action)} ${arrow}</a><nav aria-label="Season tools">${focus.links.map(([label,href])=>`<a href="${esc(href)}">${esc(label)} ${arrow}</a>`).join('')}</nav></section>`;
}
