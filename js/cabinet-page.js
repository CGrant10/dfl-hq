// Register shared surfaces as async panels arrive. Page headings stay still.
const routes=new Set(['home', 'clubhouse', 'trade', 'sportsbook', 'analyzer', 'history', 'stakes', 'rules', 'profile', 'notifications', 'facts', 'finances', 'calendar', 'polls', 'wall', 'keepers', 'proposals']);
const excluded='.bx-stage,.home-broadcast,.nfl-game-center,.home-reel-player,[data-nfl-game-center],dialog,.state.is-error';
const panels='.home-daily-focus,.tb-offer,.td-alert-receipt,.sb-ticket,.sb-pickem-game,.clubhouse-duel,.ta-team-summary,.race-hero';
const mounts=new WeakMap();
export function mountCabinetPage(root){
 mounts.get(root)?.();
 if(!root||!routes.has(root.dataset.route))return()=>{};
 root.dataset.cabinetSystem='1';
 const decorate=()=>{
  for(const host of root.querySelectorAll(panels)){
   if(!host.closest(excluded)&&!host.closest('[data-cabinet-panel]'))host.dataset.cabinetPanel='';
  }
 };
 const changes=new MutationObserver(decorate);
 changes.observe(root,{childList:true,subtree:true});
 decorate();
 const stop=()=>{changes.disconnect();if(mounts.get(root)===stop)mounts.delete(root);};
 mounts.set(root,stop);
 return stop;
}
