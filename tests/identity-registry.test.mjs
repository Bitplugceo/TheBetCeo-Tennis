/* Batch 2 B2.3 identity registry: canonical ids, aliases, quarantine, never silent merge. */
import { buildIdentityRegistry, identityCounts, EVIDENCE_FLAGS } from "../worker/registry.js";
let pass=0,fail=0; const ok=(n,c,x)=>{if(c)pass++;else{fail++;console.log("FAIL",n,x===undefined?"":JSON.stringify(x));}};
const same=(n,a,b)=>ok(n,JSON.stringify(a)===JSON.stringify(b),[a,b]);
const now=1800000000000;
const reg=buildIdentityRegistry([
 {id:"sr:competitor:11",name:"Alpha, Al",source:"fixture",gender:"men",at:now},
 {id:"sr:competitor:11",name:"Al Alpha",source:"history",at:now+1},
 {id:"sr:competitor:12",name:"Beta, Bo",source:"fixture",gender:"men",at:now},
 {name:"Gamma, Gia",source:"ledger",at:now},
],null,now);
same("sr id is canonical pid",Object.keys(reg.players).sort(),["name:gamma gia","sr:competitor:11","sr:competitor:12"]);
same("aliases accumulate under one pid",reg.players["sr:competitor:11"].names.map(x=>x.name),["Alpha, Al","Al Alpha"]);
ok("name-only player is provisional",reg.players["name:gamma gia"].provisional===true&&reg.players["name:gamma gia"].sources.gismo===null,reg.players["name:gamma gia"]);
same("counts resolved/provisional/quarantined",identityCounts(reg),{players:3,resolved:2,provisional:1,quarantined:0,aliases:4});
/* same name, different sr ids: quarantine, never merge */
const clash=buildIdentityRegistry([
 {id:"sr:competitor:21",name:"Same, Sam",source:"fixture",at:now},
 {id:"sr:competitor:22",name:"Sam Same",source:"fixture",at:now},
],null,now);
ok("same name different ids both kept",!!clash.players["sr:competitor:21"]&&!!clash.players["sr:competitor:22"],clash);
ok("collision quarantined with reason",clash.quarantine.length===1&&clash.quarantine[0].reason==="same_name_different_ids"&&clash.players["sr:competitor:21"].status==="quarantined",clash.quarantine);
/* same sr id, wildly different names: quarantine */
const wild=buildIdentityRegistry([
 {id:"sr:competitor:31",name:"Alpha, Al",source:"fixture",at:now},
 {id:"sr:competitor:31",name:"Zulu, Zed",source:"history",at:now},
],null,now);
ok("same id wildly different names quarantined",wild.quarantine.some(q=>q.reason==="same_id_different_names")&&wild.players["sr:competitor:31"].status==="quarantined",wild);
/* merge with existing registry keeps first-seen, updates last-seen */
const merged=buildIdentityRegistry([{id:"sr:competitor:11",name:"Alpha, Al",source:"fixture",at:now+9999}],reg,now+9999);
same("merge keeps alias first/last seen",merged.players["sr:competitor:11"].names[0],[{name:"Alpha, Al",source:"fixture",firstAt:now,lastAt:now+9999}][0]);
ok("recording flags shadow, never serve",Object.values(EVIDENCE_FLAGS).every(v=>v==="shadow"),EVIDENCE_FLAGS);
console.log(`identity-registry: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
