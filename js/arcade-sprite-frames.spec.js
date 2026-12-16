import {describe,it,expect} from 'vitest';
import {broadcastSprite,sidelineSprite,spriteFrameRect} from './arcade-sprite-frames.js';
describe('registered football action frames',()=>{
 it.each(['quarterback','runner','defender','champion','chip','rivalry','record','press','ring'])('provides genuinely distinct source cells for %s',kind=>{
  const spec=broadcastSprite(`assets/arcade-${kind}.webp`);expect(spec).toBeTruthy();expect(new Set(spec.sequence).size).toBe(4);
  for(let i=0;i<spec.sequence.length;i++){const r=spriteFrameRect(spec,i,1448,1086);expect(r.x).toBeGreaterThanOrEqual(0);expect(r.y).toBeGreaterThanOrEqual(0);expect(r.x+r.width).toBeLessThanOrEqual(1448);expect(r.y+r.height).toBeLessThanOrEqual(1086);expect(r.width).toBe(362);expect(r.height).toBe(362);}
 });
 it.each(['quarterback','runner','pennant','coin'])('keeps all six %s poses inside its own atlas row',kind=>{
  const spec=sidelineSprite(kind);expect(new Set(spec.sequence).size).toBe(6);
  const cells=spec.sequence.map((_,i)=>spriteFrameRect(spec,i,1536,1024));expect(new Set(cells.map(c=>c.y)).size).toBe(1);expect(cells.at(-1).x+cells.at(-1).width).toBe(1536);expect(cells[0].height).toBe(256);
 });
 it('does not animate real player photos or unrecognized artwork',()=>{expect(broadcastSprite('https://sleepercdn.com/players/1234.png')).toBeNull();expect(broadcastSprite('assets/league-photo.webp')).toBeNull();expect(sidelineSprite('referee')).toBeNull();});
 it('repeats animation poses without growing or translating its viewport',()=>{
  const spec=broadcastSprite('assets/arcade-champion.webp');expect(spriteFrameRect(spec,2,1448,1086)).toEqual(spriteFrameRect(spec,3,1448,1086));expect(spriteFrameRect(spec,spec.sequence.length,1448,1086)).toEqual(spriteFrameRect(spec,0,1448,1086));
 });
});
