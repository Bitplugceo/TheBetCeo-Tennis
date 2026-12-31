/* Batch 2 B2.4 tournament/format/surface registry: seeded, unknown explicit, provenance. */
import { buildTournamentRegistry, tournamentCounts, TOUR_SEED, CAT_SEED } from "../worker/registry.js";
let pass=0,fail=0; const ok=(n,c,x)=>{if(c)pass++;else{fail++;console.log("FAIL",n,x===undefined?"":JSON.stringify(x));}};
const same=(n,a,b)=>ok(n,JSON.stringify(a)===JSON.stringify(b),[a,b]);
const now=1800000000000;
same("seed is 26 tours, 13 cats",[TOUR_SEED.length,CAT_SEED.length],[26,13]);
const reg=buildTournamentRegistry([],null,now);
const slam=Object.values(reg.editions).find(e=>/Wimbledon Men/.test(e.name));
ok("seeded edition exists",!!slam,slam);
same("unknown surface/format/indoor stay unknown; venue seed labelled (Batch 5)",[slam.surface,slam.format,slam.finalSet,slam.indoor,slam.venue.city,slam.venue.provenance],["unknown","unknown","unknown","unknown","London","seed_unverified"]);
ok("seed provenance recorded",slam.provenance.name.source==="embedded-2026-12-31",slam.provenance);
/* observation fills only proven fields, with provenance */
const reg2=buildTournamentRegistry([
 {tid:"sr:tournament:999",name:"Challenger - X Men Singles",cat:"Challenger",surface:"clay",indoor:false,bestOf:3,qualifying:true,source:"fixture-kept",at:now},
 {tid:"sr:tournament:998",name:"ATP - Y Men Singles",cat:"ATP",source:"fixture",at:now},
],reg,now);
const x=reg2.editions["sr:tournament:999"], y=reg2.editions["sr:tournament:998"];
same("kept fields fill with provenance",[x.surface,x.indoor,x.format,x.qualifying,x.provenance.surface.source],["clay",false,"bo3",true,"fixture-kept"]);
same("absent fields remain unknown",[y.surface,y.format,y.qualifying],["unknown","unknown","unknown"]);
same("gender from category with provenance, level is cat",[x.gender,x.level,x.provenance.gender.source],["men","Challenger","category-name"]);
const c=tournamentCounts(reg2);
ok("counts known/unknown surface+format",c.editions===28&&c.surfaceKnown===1&&c.formatKnown===1&&c.surfaceUnknown===27,c);
console.log(`tournament-registry: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
