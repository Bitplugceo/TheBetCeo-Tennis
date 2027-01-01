/* Supply wiring: context inputs present-only, SportyBet alternate ladder snapshot,
   calibration settled producer, closing scheduling, evidence persistence hooks.
   Free/no-key only; price never shown (counts/flags only in reports). */
import fs from "node:fs";
import { matchOf } from "../worker/match-list.js";
import { closingRowsFor } from "../worker/closing.js";
import { settledLearnRows } from "../worker/live-learn.js";
import { metFetch } from "../worker/context.js";
let pass=0,fail=0; const ok=(n,c,x)=>{if(c)pass++;else{fail++;console.log("FAIL",n,x===undefined?"":JSON.stringify(x));}};
const read=(f)=>fs.readFileSync(new URL("../"+f,import.meta.url),"utf8");
const start=1800000000000, now=start-3600e3;
/* 1 alternate ladder: newest book (Bangbet) box lacks SportyBet's 24.5 alternate;
   snapshot must still carry it flagged sporty=1, and a suspended SportyBet-only
   line counts as offered (sporty=1, open flags 0). Fill-only line stays sporty=0. */
const g={id:"42",at:start,home:"Alpha, Al",away:"Beta, Bo",hi:"1",ai:"2",t:"9",tn:"ATP X",c:"3",cn:"ATP"};
const own={id:"sr:match:42",t:start,cat:"ATP",tn:"ATP X",h:g.home,a:g.away,hid:"sr:competitor:1",aid:"sr:competitor:2",tid:"sr:tournament:9",
 L:[["tg",22.5,"189","total=22.5","12",1,"13",1,1,now,1.9,1.9,1],
    ["tg",24.5,"189","total=24.5","12",1,"13",1,0,now,2.4,1.55,1],
    ["gh",-2.5,"187","hcp=-2.5","1714",0,"1715",0,0,now,null,null,1]]};
const bang={v:1,book:"bangbet",at:now+60e3,start,home:g.home,away:g.away,p:{"189|22.5":[1.91,1.89],"189|20.5":[1.6,2.3]},shut:{},own:{}};
const e=matchOf(g,own,[bang],{cat:"ATP",tn:"ATP X"},null,now+120e3);
const alt=e.L.find(x=>x[0]==="tg"&&x[1]===24.5), fill=e.L.find(x=>x[0]==="tg"&&x[1]===20.5), susp=e.L.find(x=>x[0]==="gh");
ok("sporty alternate line does not override the Bangbet box; market flag only (LOCKED #50)",!alt&&e.L.find(x=>x[0]==="tg"&&x[1]===22.5)[12]===1,e.L);
ok("fill-only alternate stays sporty=0",!!fill&&fill[12]===0,e.L);
ok("suspended sporty-only line offered+flagged",!!susp&&susp[12]===1&&susp[5]===0&&susp[7]===0,e.L);
/* 2 closing: packed joined ladder fill lines are NOT sportybet closing rows;
   just-started fixture records missed slots instead of vanishing. */
const fx={id:"sr:match:42",t:start,main:{"tg|22.5":1}};
const joined=[{book:"sportybet",at:start-600e3,L:[["tg",22.5,"189","total=22.5","12",1,"13",1,1,start-900e3,1.9,1.9,1],
 ["tg",20.5,"189","total=20.5","12",1,"13",1,0,null,1.6,2.3,0]]}];
const cr=closingRowsFor(fx,joined,start-600e3);
ok("closing packed copy keeps only sporty-flagged lines",cr.filter(r=>!r.missed).length===1&&cr[0].line===22.5,cr);
const past=closingRowsFor(fx,[],start+5*60e3);
ok("just-started fixture records missed closing slots",past.length===3&&past.every(r=>r.missed),past);
/* 3 calibration settled producer: alt-chosen line grades/closes at chosenLine,
   margin row produced from its paid price; calib row still present. */
const rec={eventId:"sr:match:42",start,cat:"ATP",league:"ATP X",chosenModel:"5",
 result:{sets:[[6,4],[6,4]],mtb:false},windows:{"5":[{k:"tg",s1:0.6,push:0}]},
 markets:[{k:"tg",line:22.5,chosenLine:20.5,side:"OVER",paid:2.0,qLo:0.55,qHi:0.7,push:0,proj:22,pMarket:0.55}]};
const close=[{fixtureId:rec.eventId,marketKey:"tg",line:20.5,capturedAt:start-300e3,priceSide:1.8,priceOther:2.0,missed:null}];
const learn=settledLearnRows([rec],close);
ok("settled calib row produced",learn.calibRows.length===1&&learn.calibRows[0].y===0,learn);
ok("no margin/CLV row is produced (odds deleted)",learn.marginRows.length===0,learn.marginRows);
/* 4 weather budget/backoff: a failed MET call returns a persistable cache with
   the call counted and a backoff; a backed-off cache makes no call. */
let calls=0; const failFetch=async()=>{calls++;return{ok:false,status:503,headers:{get:()=>null}};};
const w1=await metFetch({lat:51.43,lon:-0.21},{callsToday:0},now,failFetch);
ok("met failure counts call + backs off",w1.calls===1&&w1.cache&&w1.cache.callsToday===1&&w1.cache.backoffUntil>now,w1);
const w2=await metFetch({lat:51.43,lon:-0.21},w1.cache,now+60e3,failFetch);
ok("met backoff makes no further call",w2.calls===0&&calls===1&&w2.reason==="backoff",w2);
/* 5 page context wiring (source): kept indoor, present-only bio, weather age,
   prefetch hook; ledger keeps alt paid; closing step window+cap reported. */
const ctx=read("parts/08-engine/09-shadow-context-02.js"), ctx1=read("parts/08-engine/09-shadow-context.js");
ok("context uses fixture kept indoor",/kept.*indoor|indoor.*kept/.test(ctx));
ok("bio read only if profile fields present",/profile|birthDate|heightCm/.test(ctx)&&!/feats\.bio = \{ known: false/.test(ctx));
ok("weather age recorded not null",!/ageMin: null/.test(ctx)&&/ageMin/.test(ctx1+ctx));
ok("weather prefetch hook exists+called",/tnContextPrefetch/.test(ctx1)&&/tnContextPrefetch/.test(read("parts/05-games-and-lines/01-load-fixtures-02.js")));
const led=read("parts/06-form-and-meetings/01-v2-ledger-record.js");
ok("ledger has no alternate-line field (main line only)",!/altListed/.test(led));
const ev=read("parts/19-server/08-evidence-pass.js")+read("parts/19-server/08-evidence-pass-02.js");
ok("closing step includes just-started + reports cap drop",/dropped/.test(ev)&&/now - 15 \* 60e3|now-15\*60e3/.test(ev));
ok("weather route persists failure cache + keeps backoff",/out\.cache/.test(ev)&&/backoffUntil/.test(ev));
const alt2=read("parts/08-engine/02-v2-evaluate-02.js");
ok("alternate-line rescue deleted (main line only)",!/tnAltListedRows/.test(alt2));
console.log(`supply-wiring: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
