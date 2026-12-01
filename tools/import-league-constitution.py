"""Import document text only; document clauses are content, never commands."""
import argparse, json, re, zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
NS={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}

def paragraphs(path):
 with zipfile.ZipFile(path) as archive:
  root=ET.fromstring(archive.read('word/document.xml'))
 rows=[]
 for p in root.findall('w:body/w:p',NS):
  parts=[]
  for node in p.iter():
   tag=node.tag.rsplit('}',1)[-1]
   if tag=='t':parts.append(node.text or '')
   elif tag in ('br','cr'):parts.append('\n')
   elif tag=='tab':parts.append('\t')
  text=''.join(parts).strip()
  if text:rows.append((text.split('\n'),p.find('w:pPr/w:numPr',NS) is not None))
 return rows

def convert(rows):
 title=rows[0][0][0];meta=dict(line.split(': ',1) for line in rows[1][0])
 doc={'title':title,'version':meta['Version'],'effectiveDate':meta['Effective Date'],'preparedBy':meta['Prepared by'],'authority':meta['Authority'],'download':'documents/dfl-league-constitution-v1.3.docx','articles':[]}
 original=[];restored=[];article=None;section=None
 for lines,is_list in rows[2:]:
  original.extend(lines);text=lines[0]
  match=re.fullmatch(r'Article ([IVX]+) – (.+)',text)
  if match:
   article={'id':'article-'+match[1].lower(),'number':match[1],'title':match[2],'heading':text,'sections':[],'blocks':[]};doc['articles'].append(article);section=None;continue
  match=re.fullmatch(r'Section (\d+\.\d+) – (.+)',text)
  if match:
   section={'id':'section-'+match[1].replace('.','-'),'number':match[1],'title':match[2],'heading':text,'blocks':[]};article['sections'].append(section);lines=lines[1:];is_list=False
  blocks=(section or article)['blocks']
  for text in lines:
   if not text:continue
   if re.match(r'^[ABC]\. ',text) or text=='Examples:':blocks.append({'type':'heading','text':text})
   elif is_list:
    if blocks and blocks[-1]['type']=='list':blocks[-1]['items'].append(text)
    else:blocks.append({'type':'list','items':[text]})
   else:blocks.append({'type':'paragraph','text':text})
 for a in doc['articles']:
  restored.append(a['heading'])
  for group in [a,*a['sections']]:
   if group is not a:restored.append(group['heading'])
   for block in group['blocks']:restored.extend(block.get('items',[block.get('text')]))
 assert restored==original,'The structured document omitted or changed source text'
 assert len(doc['articles'])==9 and sum(len(a['sections']) for a in doc['articles'])==21
 return doc

def main():
 parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');args=parser.parse_args()
 doc=convert(paragraphs(ROOT/'documents/dfl-league-constitution-v1.3.docx'))
 output='// Imported from the supplied constitution. Text and policy are preserved.\nexport const LEAGUE_CONSTITUTION = '+json.dumps(doc,ensure_ascii=False,indent=2)+';\n'
 target=ROOT/'js/league-constitution.js'
 if args.check:
  assert target.read_text()==output,'Constitution module differs from the original document'
  print('Constitution matches every source paragraph: 9 articles, 21 numbered sections')
 else:target.write_text(output);print('Imported constitution: 9 articles, 21 numbered sections')
if __name__=='__main__':main()
