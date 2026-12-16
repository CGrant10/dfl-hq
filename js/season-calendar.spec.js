import {describe,it,expect,vi,afterEach} from 'vitest';
vi.mock('./league-state.js',()=>({loadLeagueState:vi.fn()}));
import {mountSeasonCalendar} from './season-calendar.js';
afterEach(()=>vi.useRealTimers());
it('checks on entry and visible return, emits only calendar changes, and stops in the background',async()=>{
 vi.useFakeTimers();const doc=new EventTarget(),win=new EventTarget();doc.visibilityState='visible';win.navigator={onLine:true};
 const state={seasonContext:{key:'regular',season:2026,currentWeek:14,decisionSeason:2026}};
 const load=vi.fn().mockResolvedValue(state),changed=vi.fn();win.addEventListener('dfl:season-changed',changed);
 const stop=mountSeasonCalendar({win,doc,load});await vi.advanceTimersByTimeAsync(10);expect(changed).toHaveBeenCalledTimes(1);
 win.dispatchEvent(new Event('hashchange'));await vi.advanceTimersByTimeAsync(100);expect(load).toHaveBeenCalledTimes(2);expect(changed).toHaveBeenCalledTimes(1);
 load.mockResolvedValue({seasonContext:{...state.seasonContext,key:'playoffs',currentWeek:15}});
 win.dispatchEvent(new Event('focus'));await vi.advanceTimersByTimeAsync(100);expect(changed).toHaveBeenCalledTimes(2);
 doc.visibilityState='hidden';doc.dispatchEvent(new Event('visibilitychange'));await vi.advanceTimersByTimeAsync(900000);expect(load).toHaveBeenCalledTimes(3);
 doc.visibilityState='visible';doc.dispatchEvent(new Event('visibilitychange'));await vi.advanceTimersByTimeAsync(100);expect(load).toHaveBeenCalledTimes(4);
 stop();win.dispatchEvent(new Event('hashchange'));await vi.advanceTimersByTimeAsync(900000);expect(load).toHaveBeenCalledTimes(4);
});
