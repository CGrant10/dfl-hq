import {esc} from './ui.js';
import {normalizeReceivePositions,setReceivePositions,receivePositionsMarkup} from './trade-receive-controls.js';
import {protectedPlayerIds,setProtectedPlayers} from './trade-protected-players.js';
import {offerPlayerLimit} from './trade-package-limits.js';
import {protectedPlayersButton} from './trade-protected-ui.js';
const goals=[['best','Best fit'],['starter','Better starter'],['consolidate','Depth → stud'],['RB','RB help'],['WR','WR help'],['TE','TE help'],['QB','QB help']];
const count=value=>['1','2','3','4','5','6','7'].includes(String(value))?String(value):'any';
export function applyTradeOptions(shop,options,{team,pool}){
 setReceivePositions(shop,options.receivePositions,pool);
 setProtectedPlayers(shop,protectedPlayerIds(options.excludedSendIds,team),team);
 shop.goal=goals.some(([id])=>id===options.goal)&&(!['QB','RB','WR','TE'].includes(options.goal)||shop.receivePositions.includes(options.goal))?options.goal:'best';
 shop.horizon=options.horizon==='next4'?'next4':'season';
 shop.maxPlayers=offerPlayerLimit(options.maxPlayers,shop.sendAnchors,shop.receiveAnchors,2+(shop.memberIds?.length||0));
 shop.sendCount=count(options.sendCount);shop.receiveCount=count(options.receiveCount);
 for(const [field,anchors,opposite] of [['sendCount',shop.sendAnchors,shop.receiveAnchors],['receiveCount',shop.receiveAnchors,shop.sendAnchors]])if(shop[field]!=='any'&&(Number(shop[field])<anchors.length||Number(shop[field])+Math.max(1,opposite.length)+(shop.memberIds?.length||0)>shop.maxPlayers))shop[field]='any';
 if(shop.sendCount!=='any'&&shop.receiveCount!=='any'&&Number(shop.sendCount)+Number(shop.receiveCount)+(shop.memberIds?.length||0)>shop.maxPlayers)shop.receiveCount='any';
}
export function tradeOptionsChips(shop,pool){
 const positions=normalizeReceivePositions(shop.receivePositions),chips=[];
 if(positions.length<4)chips.push(['positions',positions.length?positions.join(' + '):'No positions']);
 if(shop.maxPlayers<8)chips.push(['size',`Up to ${shop.maxPlayers} players`]);
 if(shop.sendCount!=='any')chips.push(['sendCount',`Send ${shop.sendCount}`]);
 if(shop.receiveCount!=='any')chips.push(['receiveCount',`Get ${shop.receiveCount}`]);
 if(shop.horizon==='next4')chips.push(['horizon','Next 4 weeks']);
 if(shop.goal&&shop.goal!=='best')chips.push(['goal',goals.find(([id])=>id===shop.goal)?.[1]||shop.goal]);
 for(const id of shop.excludedSendIds||[])chips.push([`protect:${id}`,`Keep ${pool.get(String(id))?.name||id}`]);
 return chips;
}
// The complete search lives in one place. Roster exclusions use the same
// staged picker as manual trades; changing a select never remounts this panel.
export function tradeOptionsMarkup(shop,pool){
 const chips=tradeOptionsChips(shop,pool),positions=normalizeReceivePositions(shop.receivePositions);
 const minimum=offerPlayerLimit(2,shop.sendAnchors,shop.receiveAnchors,2+(shop.memberIds?.length||0));
 const select=(field,label,options)=>`<label><span>${label}</span><select data-tb-option="${field}" aria-label="${label}">${options.map(([value,text,disabled])=>`<option value="${value}"${String(shop[field])===String(value)?' selected':''}${disabled?' disabled':''}>${text}</option>`).join('')}</select></label>`;
 const counts=(side,other)=>[['any','Any'],...Array.from({length:7},(_,i)=>{const n=i+1;return [String(n),String(n),n<(shop[side+'Anchors']||[]).length||n+Math.max(1,Number(shop[other+'Count'])||0,(shop[other+'Anchors']||[]).length)+(shop.memberIds?.length||0)>shop.maxPlayers]})];
 const sizeSummary=[shop.sendCount!=='any'?`Send ${shop.sendCount}`:'',shop.receiveCount!=='any'?`Get ${shop.receiveCount}`:'',`Max ${shop.maxPlayers}`,shop.horizon==='next4'?'Next 4 weeks':'Season'].filter(Boolean).join(' · ');
 const sizeCustom=shop.sendCount!=='any'||shop.receiveCount!=='any'||shop.maxPlayers<8||shop.horizon==='next4';
 return `<section class="tb-options-bar" aria-label="Search settings">
  <header class="tb-settings-heading"><h2>Filters</h2><button type="button" class="linkbtn" data-tb-reset-options${chips.length?'':' disabled'}>Reset filters</button></header>
  <div class="tb-settings-positions"><span>Positions <small>Both sides</small></span>${receivePositionsMarkup(positions)}</div>
  <div class="tb-settings-fields">
   ${select('goal','Find me',goals.map(([id,label])=>[id,label,['QB','RB','WR','TE'].includes(id)&&!positions.includes(id)]))}
   <div class="tb-settings-protected">${protectedPlayersButton(shop.excludedSendIds)}</div>
  </div>
  <details id="trade-size-options" class="tb-size-options"${(shop.sizeOpen??sizeCustom)?' open':''}><summary><strong>Size & timeframe</strong><span data-tb-size-summary>${esc(sizeSummary)}</span></summary><div class="tb-settings-fields">
   ${select('horizon','Plan for',[['season','Season'],['next4',shop.weeklyAvailable===false?'Next 4 weeks · in season':'Next 4 weeks',shop.weeklyAvailable===false]])}
   ${select('sendCount','You send',counts('send','receive'))}
   ${select('receiveCount','You get',counts('receive','send'))}
   ${select('maxPlayers','Max players',Array.from({length:9-minimum},(_,i)=>[String(i+minimum),String(i+minimum)]))}
  </div></details>
  <div class="tb-settings-bottom"><a href="https://fantasycalc.com/database" target="_blank" rel="noopener noreferrer" aria-label="Open FantasyCalc trade database; choose 12 teams, one quarterback, full PPR and redraft">Real trade market <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg></a></div>
  <div class="tb-options-status" role="status">${shop.scheduleLoading?'Checking schedules…':shop.scheduleError?'Schedules unavailable <button type="button" class="linkbtn" data-tb-retry-schedules>Retry</button>':''}</div>
 </section><div class="tb-active-filters" data-tb-active-filters aria-label="Players excluded from offers">${chips.filter(([key])=>key.startsWith('protect:')).map(([key,label])=>`<button type="button" data-tb-remove-filter="${esc(key)}" aria-label="Remove filter: ${esc(label)}"><span data-ui-name>${esc(label)}</span><i aria-hidden="true">×</i></button>`).join('')}</div>`;
}
