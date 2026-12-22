const pick=(items,key)=>{let hash=0;for(const char of String(key||''))hash=(Math.imul(hash,31)+char.charCodeAt(0))>>>0;return items[hash%items.length]};
export const DAILY_INK_ART=['assets/studio-hero-player.webp','assets/broadcast-runner-ink.webp','assets/broadcast-defender-ink.webp'];
export function dailyInkArt(date){
 const day=Date.parse(String(date)+'T12:00:00Z');
 return DAILY_INK_ART[Number.isFinite(day)?Math.floor(day/86400000)%DAILY_INK_ART.length:0];
}
// Banter follows the official result. A provisional hit is never a paid slip.
export function ticketAftermath({status='open',pulled=false,pending=false,id=''}={}){
 if(pending)return {tone:'pending',label:'Grading pending',banter:'Waiting on the house.'};
 if(pulled)return {tone:'void',label:'Pulled',banter:'Pulled the plug.'};
 if(status==='won')return {tone:'won',label:'Cashed',banter:pick(['Cash it. Talk shit.','The house can eat this one.','Paid. Now be fucking unbearable.'],id)};
 if(status==='lost')return {tone:'lost',label:'Torn up',banter:pick(['Donation received. Fucking generous.','The house thanks you for your service.','One ticket. Absolutely fucking cooked.'],id)};
 if(status==='void')return {tone:'void',label:'Void',banter:'No contest. Run it back.'};
 return {tone:'open',label:'Open',banter:'Let the ticket talk.'};
}
