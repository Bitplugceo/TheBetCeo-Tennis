/* Batch 2 B2.7 daily coverage report + replay proof. Counts only, never prices. */
import { dailyCoverageReport, replayEvidence, predictionEvidenceRow } from "../worker/evidence.js";
import { coverageCounters } from "../worker/evidence.js";
let pass=0,fail=0; const ok=(n,c,x)=>{if(c)pass++;else{fail++;console.log("FAIL",n,x===undefined?"":JSON.stringify(x));}};
const same=(n,a,b)=>ok(n,JSON.stringify(a)===JSON.stringify(b),[a,b]);
const now=1800000000000;
const cov=coverageCounters([{cat:"ATP",kept:{surface:"clay"},L:[["tg",22.5,"189","total=22.5","12",1,"13",1,1,now-60e3,1.91,1.89,1]]},{cat:"Challenger",ql:1,L:[]}],now);
const report=dailyCoverageReport({day:"2027-01-15",coverage:cov,identity:{players:10,resolved:8,provisional:2,quarantined:1,aliases:12},
 tournaments:{editions:28,surfaceKnown:7,formatKnown:14,surfaceUnknown:21,formatUnknown:14},
 predictions:{rows:5,shadowRows:4},closing:{rows:9,bySlot:{"T-60":3,"T-15":3,last:2,missed:1},fixtures:3},puts:{day:12,budgetPct:1}});
same("report day and headline counts",[report.day,report.fixtures,report.withLines,report.pricesPresent],[ "2027-01-15",2,1,2]);
same("percents measured from counts",[report.surfaceKnownPct,report.identityResolvedPct,report.registrySurfaceKnownPct,report.closeCapturedPct],[50,80,25,89]);
ok("report carries no price value",!/1\.91|1\.89/.test(JSON.stringify(report)),report);
ok("flags and retention stated",report.flags.closing==="shadow"&&report.retentionDays.closing===730&&report.retentionDays.coverage===400,report);
/* replay: stored evidence row reproduces markets exactly and hash verifies */
const rec={eventId:"sr:match:42",start:now+3600e3,at:now,build:"tn-test",cat:"ATP",players:["Alpha, Al","Beta, Bo"],
 markets:[{k:"tg",line:22.5,s1:0.58,push:0.02,proj:22.1,pick:"OVER",side:"OVER"}],windows:{p5:[{k:"tg",s1:0.58}]}};
const row=predictionEvidenceRow(rec), replay=replayEvidence(row);
ok("replay verifies hash and markets",replay.ok===true&&JSON.stringify(replay.markets)===JSON.stringify(row.markets),replay);
const tampered=JSON.parse(JSON.stringify(row)); tampered.markets[0].q=0.99;
ok("tampered replay fails verification",replayEvidence(tampered).ok===false,replayEvidence(tampered));

/* wiring: evidencePass + ledger evidence + counts-only route, fake store, zero upstream */
const { evidencePass, recordPredictionEvidence } = await import("../worker/backend.js");
function fakeBucket(){const m=new Map();return{m,async get(k){const v=m.get(k);return v?{etag:v.etag,text:async()=>v.text}:null;},
 async put(k,text,opts){const ex=m.get(k);const oi=opts&&opts.onlyIf;
  if(oi&&oi.etagMatches&&(!ex||ex.etag!==oi.etagMatches))return null;
  if(oi&&oi.etagDoesNotMatch==="*"&&ex)return null;
  const etag="e"+Math.random();m.set(k,{text:typeof text==="string"?text:JSON.stringify(text),etag});return{etag};},
 async list({prefix}){return{objects:[...m.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false};},
 async delete(keys){keys.forEach(k=>m.delete(k));}};}
const env={BRAIN_BUCKET:fakeBucket()};
const start=now+50*60e3;
const snap={events:[{id:"sr:match:42",t:start,cat:"ATP",tid:"sr:tournament:999",tn:"ATP X",h:"Alpha, Al",a:"Beta, Bo",hid:"sr:competitor:11",aid:"sr:competitor:12",la:now,
  L:[["tg",22.5,"189","total=22.5","12",1,"13",1,1,now-60e3,1.91,1.89,1]],M:{tg:[0,"main"]}}],
  coverage:coverageCounters([{cat:"ATP",L:[["tg",22.5,"189","total=22.5","12",1,"13",1,1,now-60e3,1.91,1.89,1]]}],now)};
const passOut=await evidencePass(env,snap,now);
ok("evidence pass counts identity/tournaments/closing",passOut.registry.identity.resolved===2&&passOut.registry.tournaments.editions===27&&passOut.closing.written>=1,passOut);
const keys=[...env.BRAIN_BUCKET.m.keys()];
ok("registry, closing and coverage stored under tennis/v2 evidence keys",
  keys.some(k=>k.endsWith("registry/players.json"))&&keys.some(k=>k.includes("evidence/closing/"))&&keys.some(k=>k.includes("evidence/coverage/")),keys);
const led=await recordPredictionEvidence(env,[rec]);
const led2=await recordPredictionEvidence(env,[rec]);
same("ledger evidence append-only through backend",[led.written,led2.refused],[1,1]);
console.log(`coverage-report wiring: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
