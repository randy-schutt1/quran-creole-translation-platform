import { serviceClient } from "../scripts/_supabase.mjs";
const db=serviceClient();
const {data:ayahs}=await db.from("ayahs").select("id,ayah_number").eq("surah_number",5);
const ids=ayahs.map(a=>a.id);
let segs=[];for(let i=0;i<ids.length;i+=200){const{data}=await db.from("segments").select("id,status").in("ayah_id",ids.slice(i,i+200));segs=segs.concat(data||[]);}
const st={};for(const s of segs)st[s.status]=(st[s.status]||0)+1;
const segIds=segs.map(s=>s.id);
let vs=[];for(let i=0;i<segIds.length;i+=200){const{data}=await db.from("translation_versions").select("id,is_current,source_type,translator_notes").in("segment_id",segIds.slice(i,i+200));vs=vs.concat(data||[]);}
let tc=[];for(let i=0;i<segIds.length;i+=200){const{data}=await db.from("translation_current").select("segment_id").in("segment_id",segIds.slice(i,i+200));tc=tc.concat(data||[]);}
console.log("segment status:",JSON.stringify(st));
console.log("versions:",vs.length,"| is_current=true:",vs.filter(v=>v.is_current).length,"(must be 0)");
console.log("source_type:",JSON.stringify(vs.reduce((a,v)=>(a[v.source_type]=(a[v.source_type]||0)+1,a),{})));
console.log("translation_current rows:",tc.length,"(must be 0 — drafts are not current)");
console.log("versions carrying a translator note:",vs.filter(v=>v.translator_notes).length);
console.log("flagged for imam:",vs.filter(v=>(v.translator_notes||"").includes("⚑")).length);
