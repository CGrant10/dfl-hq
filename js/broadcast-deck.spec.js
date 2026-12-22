import {describe,expect,it,vi} from 'vitest';
vi.mock('./supabase.js',()=>({db:()=>{throw Error('No database access in deck tests')},configured:false}));
vi.mock('./members.js',()=>({memberImage:vi.fn(()=>'https://example.com/member-profile.jpg'),currentMember:()=>null,loadMemberDirectory:async()=>[]}));
import {buildDeck,GENERATORS,DWELL,dwellMs} from './broadcast-deck.js';
import {memberImage} from './members.js';

describe('broadcast reading time',()=>{
 it('gives automatic awards and records time to read while honoring stored timing',()=>{
  expect(DWELL.champion).toBe(3400);expect(DWELL.stat).toBe(3200);
  for(const treatment of ['champion','stat','announcement']){
   expect(dwellMs(3,treatment)).toBe(3000);
   expect(dwellMs(8,treatment)).toBe(8000);
   expect(dwellMs(null,treatment)).toBe(DWELL[treatment]);
  }
 });
});

describe('Arena broadcast removal',()=>{
 it('keeps completed Arena results out without blanking the deck',()=>{
  const ctx={members:[{id:1,display_name:'Race winner'}],lore:{arenaEvents:[{id:42,name:'Old draft race'}],arenaResults:[{event_id:42,member_id:1,place:1}]}};
  const deck=buildDeck(ctx,{max:40});
  expect(deck.some(item=>item.kind==='arena'||item.href==='#/arena?id=42')).toBe(false);
  expect(deck.length).toBeGreaterThan(0);
 });
});


describe('award artwork ownership',()=>{
 it('keeps automatic story identity when fresh stories join ahead of the current slide',()=>{
  const ctx={leagues:[{season:2025,champion_user_id:'winner'}],name:()=>({memberId:'member',label:'Klutch Sports Group',sub:'Owner'})};
  const off=new Set(GENERATORS.map(([id])=>id).filter(id=>id!=='champion'));
  const first=buildDeck(ctx,{off,max:10}),fresh=buildDeck(ctx,{off,max:10,custom:[{id:'late',source:'manual',treatment:'announcement',priority:9999,headline:'New league story'}]});
  expect(fresh.find(story=>story.kind==='champion').id).toBe(first[0].id);
 });
 it('keeps current and past champions independent of member photos',()=>{
  vi.mocked(memberImage).mockClear();
  const ctx={leagues:[{season:2025,champion_user_id:'winner',last_place_user_id:'loser'},{season:2024,champion_user_id:'past'}],members:[{id:'member',profile_image:'https://example.com/member-profile.jpg',broadcast_image:'https://example.com/member-broadcast.jpg'}],name:()=>({memberId:'member',label:'Current team name',sub:'Owner'})};
  const enabled=new Set(['champion','pastChampions','chipEater']);
  const off=new Set(GENERATORS.map(([id])=>id).filter(id=>!enabled.has(id)));
  const deck=buildDeck(ctx,{off,max:10});
  expect(deck.map(item=>item.generator)).toEqual(expect.arrayContaining([...enabled]));
  expect(deck.filter(item=>item.variant!=='chip').every(item=>item.image==='assets/broadcast-champion-photo.webp')).toBe(true);
  expect(deck.find(item=>item.variant==='chip')?.image).toBe('assets/broadcast-chip-photo.webp');
  expect(deck.every(item=>item.headline==='Current team name'&&item.href.startsWith('#/history?tab=seasons&season='))).toBe(true);
  expect(memberImage).not.toHaveBeenCalled();
 });
});
