import {describe,it,expect} from 'vitest';
import {dailyInkArt,DAILY_INK_ART,ticketAftermath} from './football-ink-model.js';
describe('football ink presentation follows actual league state',()=>{
 it('rotates all three daily illustrations while keeping a given date stable',()=>{
  const days=['2026-12-03','2026-12-04','2026-12-05'];
  expect(new Set(days.map(dailyInkArt))).toEqual(new Set(DAILY_INK_ART));
  expect(dailyInkArt(days[0])).toBe(dailyInkArt(days[0]));expect(dailyInkArt('invalid')).toBe(DAILY_INK_ART[0]);
 });
 it('never celebrates a pending hit as cashed, including an inconsistent won input',()=>{
  for(const status of ['open','won','lost'])expect(ticketAftermath({status,pending:true,id:1})).toMatchObject({tone:'pending',label:'Grading pending',banter:'Waiting on the house.'});
 });
 it('keeps pulled and void entries out of won/lost roasts',()=>{
  expect(ticketAftermath({status:'lost',pulled:true})).toMatchObject({tone:'void',label:'Pulled'});
  expect(ticketAftermath({status:'void'})).toMatchObject({tone:'void',label:'Void'});
 });
 it('shares stable result-specific banter between page and printed slip',()=>{
  expect(ticketAftermath({status:'won',id:'a'})).toEqual(ticketAftermath({status:'won',id:'a'}));
  expect(ticketAftermath({status:'won',id:'a'}).tone).toBe('won');expect(ticketAftermath({status:'lost',id:'a'}).tone).toBe('lost');
 });
});
