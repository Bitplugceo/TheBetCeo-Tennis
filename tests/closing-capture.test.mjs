/* Batch 2 B2.6 closing capture: T-60/T-15/last honest slots, same-book, missed recorded,
   exact T-2 never faked, zero upstream requests (pure function of copies already read). */
import { closingRowsFor, slotFor, closeOf, closingCounts } from "../worker/closing.js";
let pass=0,fail=0; const ok=(n,c,x)=>{if(c)pass++;else{fail++;console.log("FAIL",n,x===undefined?"":JSON.stringify(x));}};
const same=(n,a,b)=>ok(n,JSON.stringify(a)===JSON.stringify(b),[a,b]);
const start=1800000000000;
same("slot windows honest",[slotFor(60),slotFor(38),slotFor(37),slotFor(15),slotFor(8),slotFor(7),slotFor(2),slotFor(0),slotFor(-1),slotFor(90)],
 ["T-60","T-60","T-15","T-15","T-15","last","last","last",null,null]);
const fixture={id:"sr:match:42",t:start,cat:"ATP",tn:"ATP X",main:{"tg|22.5":1}};
const copies=[{v:1,book:"bangbet",id:"42",at:start-58*60e3,start,home:"Alpha, Al",away:"Beta, Bo",p:{"189|22.5":[1.91,1.89],"204:1|9.5":[1.8,2.0],"204:2|9.5":[1.7,2.1],"186|":[1.5,2.5]},shut:{"187|-2.5":start-58*60e3}}];
const rows=closingRowsFor(fixture,copies,start-58*60e3);
same("only the seven markets, first set only, no winner",rows.map(r=>r.marketKey).sort(),["ft","gh","tg"]);
const tg=rows.find(r=>r.marketKey==="tg");
same("row carries measured minutes, same book, main flag",[tg.slot,tg.minutesBeforeStart,tg.book,tg.mainLine,tg.quoteAt,tg.capturedAt],["T-60",58,"bangbet",true,null,start-58*60e3]);
ok("suspended line recorded suspended, no invented price",rows.find(r=>r.marketKey==="gh").suspended===true&&rows.find(r=>r.marketKey==="gh").priceSide===null,rows);
ok("closeId deterministic for dedupe",closingRowsFor(fixture,copies,start-58*60e3)[0].closeId===rows[0].closeId,rows[0].closeId);
/* sporty own packed lines: quote time kept */
const sporty=closingRowsFor(fixture,[{book:"sportybet",at:start-14*60e3,start,L:[["tg",22.5,"189","total=22.5","12",1,"13",1,1,start-20*60e3,1.92,1.88,1]]}],start-14*60e3);
same("sporty quoteAt kept, slot T-15 measured",[sporty[0].slot,sporty[0].minutesBeforeStart,sporty[0].quoteAt],["T-15",14,start-20*60e3]);
/* first seen late: earlier slots missed with reason, never backfilled */
const late=closingRowsFor(fixture,copies,start-10*60e3);
ok("missed T-60 recorded with reason",late.some(r=>r.slot==="T-60"&&r.missed==="not_captured_before_slot"),late.map(r=>r.slot+":"+(r.missed||"")));
ok("no exact T-2 claim anywhere",!JSON.stringify(late).includes('"T-2"'),late);
/* close definition: last row captured <= start, age <= 15 min */
const all=[...rows,...sporty];
same("close is freshest qualifying row",closeOf(all,start).slot,"T-15");
same("stale-only close is missing, not faked",closeOf(rows,start),null);
const c=closingCounts(all);
ok("counts by slot, counts only",c.rows===5&&c.bySlot["T-60"]===3&&c.bySlot["T-15"]===1&&c.bySlot.missed===1&&!JSON.stringify(c).includes("1.9"),c);
console.log(`closing-capture: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
