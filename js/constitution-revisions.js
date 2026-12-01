// Dates belong to league rules, not app releases. Never infer an amendment from
// an upload, deploy, formatting change or the date a member opens the book.
export const CONSTITUTION_SOURCE_EDITION = Object.freeze({version:'1.3',effectiveOn:'2025-08-08'});
// Append approved amendments in chronological order. Each entry preserves both
// complete versions of its article/section; see documents/constitution-maintenance.md.
export const CONSTITUTION_AMENDMENTS = [];

export function rulebookDate(iso){
 const date=new Date(iso+'T12:00:00Z');
 return Number.isNaN(date.getTime())?'':new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(date);
}
export const revisionsFor=(id,amendments=CONSTITUTION_AMENDMENTS)=>amendments.filter(row=>row.targetId===id).slice().reverse();
export const revisionSnapshot=group=>({title:group.title,heading:group.heading,blocks:group.blocks});

// Replaying the ledger makes an unrecorded policy edit fail verification. The
// archived baseline is independent of the current imported Word document.
export function validateConstitutionHistory(current,baseline,amendments=CONSTITUTION_AMENDMENTS){
 const groups=doc=>doc.articles.flatMap(a=>[a,...a.sections]);
 const state=new Map(groups(baseline).map(group=>[group.id,revisionSnapshot(group)])),ids=new Set();
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const validDate=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;
 let last=CONSTITUTION_SOURCE_EDITION.effectiveOn;
 for(const row of amendments){
  if(!row.id||ids.has(row.id)||!state.has(row.targetId))throw Error('Amendment needs a unique ID and a known article or section');
  if(!validDate(row.revisedOn)||!validDate(row.effectiveOn)||row.revisedOn<last||row.effectiveOn<CONSTITUTION_SOURCE_EDITION.effectiveOn)throw Error('Amendment dates must be real, explicit and chronological');
  if(!row.version||!row.summary?.trim())throw Error('Amendment needs an edition and a change summary');
  if(!equal(state.get(row.targetId),row.previous))throw Error('Amendment must preserve the complete previous wording');
  if(!row.next?.title||!row.next.heading||!Array.isArray(row.next.blocks)||equal(row.previous,row.next))throw Error('Amendment must contain changed replacement wording');
  state.set(row.targetId,row.next);ids.add(row.id);last=row.revisedOn;
 }
 const actual=groups(current);
 if(actual.length!==state.size||actual.some(group=>!equal(state.get(group.id),revisionSnapshot(group))))throw Error('Constitution wording changed without a matching amendment record');
 return true;
}
