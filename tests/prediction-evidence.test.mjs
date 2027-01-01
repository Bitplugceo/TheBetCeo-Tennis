/* Batch 2 B2.5 immutable prediction evidence. No price and no price receipt
   (LOCKED #52, owner 2 Jan 2027) is copied into evidence rows or reports. */
import { predictionEvidenceRow, writeEvidenceRows } from "../worker/evidence.js";
let pass=0,fail=0; const ok=(n,c,x)=>{if(c)pass++;else{fail++;console.log("FAIL",n,x===undefined?"":JSON.stringify(x));}};
const same=(n,a,b)=>ok(n,JSON.stringify(a)===JSON.stringify(b),[a,b]);
const now=1800000000000;
const rec={eventId:"sr:match:42",start:now+3600e3,at:now,rx:now+1000,build:"tn-test",league:"ATP - X",cat:"ATP",gender:"men",surface:"",model:"p5",bo:3,players:["Alpha, Al","Beta, Bo"],
 markets:[{k:"tg",line:22.5,s1:0.58,push:0.02,proj:22.1,pick:"OVER",side:"OVER",paid:1.91,shadowPrice:{status:"PRICED",book:"bangbet",price:1.88}}],
 windows:{p5:[{k:"tg",s1:0.58}],"5":[{k:"tg",s1:0.55}]}};
const row=predictionEvidenceRow(rec);
ok("predId content-addressed and stable",row.predId===predictionEvidenceRow(rec).predId&&row.predId.length>=8,row.predId);
same("markets recorded without any price value",row.markets,[{key:"tg",line:22.5,chosenLine:null,side:"OVER",q:0.58,qLo:null,qHi:null,nEff:null,push:0.02,proj:22.1,pick:"OVER",reason:null}]);
ok("no price value anywhere in evidence row",!/1\.91|1\.88/.test(JSON.stringify(row)),row);
same("candidates recorded, unproven fields null",row.candidates,[{key:"5",c:null,d:null,sigR:null,nEff:null},{key:"p5",c:null,d:null,sigR:null,nEff:null}]);
same("players provisional pids from names",[row.players.a.pid,row.players.a.provisional],["name:al alpha",true]);
ok("flag state recorded shadow",row.flagState.predictions==="shadow",row.flagState);
ok("inputs hash stable",row.inputsHash===predictionEvidenceRow(rec).inputsHash,row.inputsHash);
ok("no receipt stands in the evidence row (LOCKED #52)", !("receiptRef" in row) && !/receipt/i.test(JSON.stringify(row)), row);
/* append-only CAS store: second write same predId is a no-op */
function fakeBucket(){const m=new Map();return{m,async get(k){const v=m.get(k);return v?{etag:v.etag,text:async()=>v.text}:null;},
 async put(k,text,opts){const ex=m.get(k);const oi=opts&&opts.onlyIf;
  if(oi&&oi.etagMatches&&(!ex||ex.etag!==oi.etagMatches))return null;
  if(oi&&oi.etagDoesNotMatch==="*"&&ex)return null;
  const etag="e"+Math.random();m.set(k,{text,etag});return{etag};},
 async list({prefix}){return{objects:[...m.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false};},
 async delete(keys){keys.forEach(k=>m.delete(k));}};}
const env={BRAIN_BUCKET:fakeBucket()};
const w1=await writeEvidenceRows(env,[row]);
const tampered=Object.assign({},row,{markets:[]});
const w2=await writeEvidenceRows(env,[tampered]);
same("first write stored, second same predId refused",[w1,w2],[{written:1,refused:0},{written:0,refused:1}]);
const stored=[...env.BRAIN_BUCKET.m.values()].map(v=>JSON.parse(v.text)).find(v=>v.rows);
same("stored row unchanged by tampered rewrite",stored.rows[row.predId].markets,row.markets);
console.log(`prediction-evidence: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
