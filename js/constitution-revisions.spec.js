import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {LEAGUE_CONSTITUTION as doc} from './league-constitution.js';
import {CONSTITUTION_AMENDMENTS,validateConstitutionHistory,revisionSnapshot,revisionsFor,rulebookDate} from './constitution-revisions.js';
const baseline=JSON.parse(readFileSync(new URL('../documents/constitution-v1.3-baseline.json',import.meta.url),'utf8'));
const change=()=>{
 const next=structuredClone(baseline),section=next.articles[0].sections[0],previous=structuredClone(revisionSnapshot(section));
 section.blocks[0].text+=' Test amendment.';
 return {next,row:{id:'test-amendment',targetId:section.id,version:'1.4',revisedOn:'2026-12-01',effectiveOn:'2026-12-08',summary:'Test-only amendment',previous,next:revisionSnapshot(section)}};
};
describe('constitution amendment history',()=>{
 it('keeps the source edition intact without inventing past amendments',()=>{
  expect(CONSTITUTION_AMENDMENTS).toEqual([]);expect(validateConstitutionHistory(doc,baseline)).toBe(true);
 });
 it('rejects unrecorded wording changes and accepts a complete replayable amendment',()=>{
  const {next,row}=change();expect(()=>validateConstitutionHistory(next,baseline,[])).toThrow('without a matching amendment');
  expect(validateConstitutionHistory(next,baseline,[row])).toBe(true);
 });
 it('requires previous wording to match the archived source exactly',()=>{
  const {next,row}=change();row.previous.blocks[0].text='Lost original wording';
  expect(()=>validateConstitutionHistory(next,baseline,[row])).toThrow('complete previous wording');
 });
 it('requires real dates, known sections and unique amendment identifiers',()=>{
  const {next,row}=change();
  expect(()=>validateConstitutionHistory(next,baseline,[{...row,revisedOn:'2026-02-30'}])).toThrow('dates');
  expect(()=>validateConstitutionHistory(next,baseline,[{...row,targetId:'section-99-9'}])).toThrow('known article');
  expect(()=>validateConstitutionHistory(next,baseline,[row,row])).toThrow('unique ID');
 });
 it('keeps revision and effective dates distinct and formats without local date drift',()=>{
  const {row}=change();expect(row.revisedOn).not.toBe(row.effectiveOn);
  expect(rulebookDate('2025-08-08')).toBe('Aug 8, 2025');expect(rulebookDate('2026-12-01')).toBe('Dec 1, 2026');
  const rows=[row,{...row,id:'later',revisedOn:'2026-12-02'}];expect(revisionsFor('section-1-1',rows).map(r=>r.id)).toEqual(['later','test-amendment']);expect(rows[0].id).toBe('test-amendment');
 });
});
