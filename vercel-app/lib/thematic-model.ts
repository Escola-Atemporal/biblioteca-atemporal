import { LEARNING_TRAILS, validTheme } from "./learning-progress.ts";

const fields = [
  "number","parent","title","audience","cover","opening","probe","project","habit","impact",
  "caseTitle","recall","sentence","situation","low","virtue","high","dilemma","second",
  "metaphor","firstName","firstTask","secondName","secondTask","measure","risk","tool",
  "debrief","video","book"
] as const;
export type FacilitationStep = {script:string; evidence:string};
type Editorial = {
  exercise:string; watch:string; policy:string; bookNote:string; licenseUrl?:string;
  cue?:{marker:string; origin:string; url:string};
  guide?:FacilitationStep[];
};
export type Theme = Record<typeof fields[number], string> & {
  editorial?:Editorial; wave:number; tags:string[]; atlas:string[]; lessons:string[]; sources:string[];
};
export type Source = {title:string; author:string; guide:string; kind:string; url:string};
export type Collection = {
  questions:string[]; pilot:{question:string;example:string;guide:string};
  version:string; reviewDate:string; status:string; atlasUrl:string;
  sources:Record<string, Source>; items:Theme[];
};

function object(v:unknown): v is Record<string,unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
function text(v:unknown): v is string { return typeof v === "string" && !!v.trim(); }
function strings(v:unknown): v is string[] { return Array.isArray(v) && v.length>0 && v.every(text); }
function https(v:unknown) {
  if (!text(v) || !URL.canParse(v)) return false;
  const url = new URL(v);
  return url.protocol==="https:" && !url.username && !url.password;
}
function source(v:unknown): v is Source {
  return object(v) && [v.title,v.author,v.guide,v.kind].every(text) && https(v.url);
}
// Optional in the original collection. Never render partial or unsafe media metadata.
function editorial(v:unknown): v is Editorial {
  if (!object(v) || ![v.exercise,v.watch,v.policy,v.bookNote].every(text)) return false;
  if (v.licenseUrl!==undefined && !https(v.licenseUrl)) return false;
  const cue=v.cue;
  if (cue!==undefined && (!object(cue) || !text(cue.marker) || !/^\d{2}:[0-5]\d$/.test(cue.marker)
      || !text(cue.origin) || !https(cue.url))) return false;
  return v.guide===undefined || (Array.isArray(v.guide) && v.guide.length===6 &&
    v.guide.every(step=>object(step) && text(step.script) && text(step.evidence)));
}
export function readCollection(raw:unknown): Collection|null {
  if (!object(raw) || !text(raw.version) || !text(raw.reviewDate) || !text(raw.status)
    || !https(raw.atlasUrl) || !object(raw.sources) || !Array.isArray(raw.items) || raw.items.length!==19) return null;
  if (!strings(raw.questions) || raw.questions.length!==6 || !object(raw.pilot)
    || ![raw.pilot.question,raw.pilot.example,raw.pilot.guide].every(text)) return null;
  const sources=raw.sources;
  if (!raw.items.every((item:unknown,i:number) => {
    if (!object(item) || !fields.every(key=>text(item[key])) || !text(item.number)
      || !validTheme(item.number) || Number(item.number)!==i+1 || item.wave!==(i<5?1:i<12?2:3)
      || !LEARNING_TRAILS.some(t=>t.number===item.parent) || !text(item.cover) || !/^[a-z-]+$/.test(item.cover)
      || !https(item.video) || !https(item.book) || !strings(item.tags) || !strings(item.atlas)
      || !strings(item.lessons) || !item.lessons.every(key=>/^(?:[1-9]|1[0-5])-[1-5]$/.test(key))
      || !strings(item.sources) || new Set(item.sources).size!==2 || item.sources.length!==2) return false;
    return item.sources.every(id=>Object.hasOwn(sources,id) && source(sources[id]));
  })) return null;
  const collection=raw as Collection;
  return {...collection,items:collection.items.map(item=>{
    if (item.editorial===undefined || editorial(item.editorial)) return item;
    const copy={...item};
    delete copy.editorial;
    return copy;
  })};
}

export const normalize = (word:string) => word.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
export function matches(search:string, words:string) {
  const haystack=normalize(words);
  return normalize(search).split(/\s+/).every(term=>haystack.includes(term));
}

// The back office and member edition are separate grants.
export function canOpenEdition(published:boolean,reviewer:boolean) {
  return published===true || reviewer===true;
}
