import {describe,it,expect} from 'vitest';
import {LEAGUE_CONSTITUTION as doc} from './league-constitution.js';
import {constitutionMarkup,constitutionTarget} from './rulebook-reader.js';
import {execFileSync} from 'node:child_process';

describe('the supplied league constitution',()=>{
 it('matches every paragraph of the original document, including the numbered policy',()=>{
  expect(execFileSync('python3',['tools/import-league-constitution.py','--check'],{encoding:'utf8'})).toContain('matches every source paragraph');
  expect(doc.articles).toHaveLength(9);expect(doc.articles.flatMap(a=>a.sections)).toHaveLength(21);
  expect(doc).toMatchObject({version:'1.3',effectiveDate:'August 08, 2025'});
 });
 it('keeps actual rule wording, examples, effective season and financial amounts',()=>{
  const text=JSON.stringify(doc);
  for(const phrase of ['Effective Beginning the 2026 Season','Rounds 6–9','Top 5','15th-round pick','three (3) consecutive','fourteen (14) calendar days','$150','$1,800','$1,650 + DFL Championship Belt','The Chip','A player drafted in Round 8 who finishes as the #3 RB → keeper cost = Round 3'])expect(text).toContain(phrase);
 });
 it('links all nine articles and 21 sections to real, unique document headings',()=>{
  const html=constitutionMarkup(),ids=[...doc.articles.flatMap(a=>[a.id,...a.sections.map(s=>s.id)])];
  expect(new Set(ids).size).toBe(30);
  for(const id of ids){expect(html).toContain(`data-rule-jump="${id}"`);expect(html).toContain(`id="${id}" tabindex="-1"`);}
  expect((html.match(/data-rule-jump=/g)||[])).toHaveLength(30);
  expect(html).toContain('download="DFL-League-Constitution-v1.3.docx"');
  expect(html).toContain('aria-label="Constitution table of contents"');
 });
 it('accepts only known article/section destinations and preserves section precedence',()=>{
  expect(constitutionTarget(new URLSearchParams('article=II'))).toBe('article-ii');
  expect(constitutionTarget(new URLSearchParams('article=ii&section=6.2'))).toBe('section-6-2');
  expect(constitutionTarget(new URLSearchParams('section=2.5'))).toBe('section-2-5');
  expect(constitutionTarget(new URLSearchParams('article=<script>&section=99.9'))).toBeNull();
 });
});
it('preserves every source paragraph when typesetting ranks and financial amounts',()=>{
 const plain=constitutionMarkup().split('<div class="constitution-articles">')[1].split('<footer')[0]
  .replace(/<\/(?:p|li|h3|h4|h5|ul|section)>/g,' ').replace(/<[^>]*>/g,'').replace(/&(amp|lt|gt|quot|#39);/g,(_s,key)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"}[key])).replace(/\s+/g,' ').trim();
 for(const article of doc.articles)for(const group of [article,...article.sections])for(const block of group.blocks){
  for(const text of block.items||[block.text])expect(plain).toContain(text.replace(/\s+/g,' ').trim());
 }
});
