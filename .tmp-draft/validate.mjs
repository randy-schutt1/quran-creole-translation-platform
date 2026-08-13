import { readFileSync } from "node:fs";
const LB='(?<![\\p{L}\\p{M}\\p{N}])', RB='(?![\\p{L}\\p{M}\\p{N}])';
const uw=(b,f='gu')=>new RegExp(`${LB}(?:${b})${RB}`,f);
let all=[];
for(const p of ['A','B','C']){
  const d=JSON.parse(readFileSync(`scripts/data/translations/surah-005.part${p}.json`,'utf8'));
  if(d.surah_number!==5) throw new Error('bad surah');
  all=all.concat(d.ayahs);
}
all.sort((a,b)=>a.ayah_number-b.ayah_number);
const nums=all.map(a=>a.ayah_number);
const missing=[]; for(let i=1;i<=120;i++) if(!nums.includes(i)) missing.push(i);
console.log(`ayat: ${all.length} | missing: ${JSON.stringify(missing)} | dupes: ${JSON.stringify(nums.filter((n,i)=>nums.indexOf(n)!==i))}`);
const checks=[
  ['curly apostrophe', /’/u],
  ['english curly quotes', /[“”]/u],
  ['double space', /  /u],
  ["p'ap (must be spaced)", uw("p['’]ap")],
  ['spaced proclitic', uw('[nlkmtyws] ap')],
  ['hyphen deictic', new RegExp(`(\\p{L})-(an?|yo|nan|lan)${RB}`,'u')],
  ['stray =', /=/u],
  ['bracket padding', /\(\s|\s\)|\[\s|\s\]/u],
  ['missing space around bracket', /(\p{L})\(|\)(\p{L})|(\p{L})\[|\](\p{L})/u],
  ['french spelling', uw('change|changer|lien|passion|priere|prière|seigneur|Bondye|Coran','u')],
  ['stray english', uw('and|the|with|from|their|they|which|God|Lord','u')],
  ['leading/trailing ws', /^\s|\s$/u],
  ['space before punct', /\s[,.;:!?]/u],
  ['ascii double quote', /"/u],
];
let bad=0;
for(const a of all) for(const [name,re] of checks)
  if(re.test(a.creole)){ console.log(`  x 5:${a.ayah_number}  ${name}`); bad++; }
let open=null; const g=[];
for(const a of all) for(const ch of a.creole){
  if(ch==='«'){ if(open!==null) g.push(`reopen ${a.ayah_number} (open since ${open})`); open=a.ayah_number; }
  else if(ch==='»'){ if(open===null) g.push(`stray > at ${a.ayah_number}`); else open=null; }
}
if(open!==null) g.push(`unclosed < from ${open}`);
for(const a of all){
  const o=(a.creole.match(/\(/g)||[]).length, c=(a.creole.match(/\)/g)||[]).length;
  const so=(a.creole.match(/\[/g)||[]).length, sc=(a.creole.match(/\]/g)||[]).length;
  if(o!==c){ console.log(`  x 5:${a.ayah_number}  unbalanced parens ${o}/${c}`); bad++; }
  if(so!==sc){ console.log(`  x 5:${a.ayah_number}  unbalanced brackets ${so}/${sc}`); bad++; }
}
console.log(`guillemet spans: ${g.length?g.join('; '):'clean'}`);
console.log(`flagged for imam: ${all.filter(a=>a.flag_for_imam).length} | notes: ${all.filter(a=>a.notes).length}`);
console.log(bad===0 ? 'MECHANICALLY CLEAN' : `ISSUES: ${bad}`);
