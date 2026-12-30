
const assert=require("node:assert/strict"); const {stripTypeScriptTypes}=require("node:module");
const fs=require("node:fs");
const source=Object.fromEntries(["config/event.ts","lib/phase.ts","app/api/register/route.ts","app/nevezes/page.tsx","app/en/nevezes/page.tsx","lib/home-content.ts","lib/format.ts","app/api/registration/[id]/pay/route.ts","app/api/stripe/webhook/route.ts","lib/registrations.ts"].map(path=>[path,fs.readFileSync(path,"utf8")]));
const modules={};
const load=(path,bindings,exportNames)=>{
 const js=stripTypeScriptTypes(source[path],{mode:"transform"}).replace(/^import .*?;\s*$/gm,"").replace(/^export /gm,"");
 return new Function(...Object.keys(bindings),js+"\nreturn {"+exportNames.join(",")+"};")(...Object.values(bindings));
};
const env={VERCEL_ENV:"production",NODE_ENV:"production"};
let time=Date.parse("2026-12-31T23:59:59.999+01:00");
const cutoff=Date.parse("2027-01-01T00:00:00+01:00");
class FakeDate extends Date { constructor(...args){ super(...(args.length?args:[time])); } static now(){return time;} }
const fakeProcess={env}; const config=load("config/event.ts",{Date:FakeDate},["EVENT"]);
const {EVENT}=config;
const phase=load("lib/phase.ts",{EVENT,Date:FakeDate,process:fakeProcess},["getPhase","registrationClosed","volunteersOpen","facePhotoEditOpen"]);
const fmt=load("lib/format.ts",{Date:FakeDate},["formatDate","formatDateRange"]);
const home=load("lib/home-content.ts",{EVENT,...phase,...fmt},["getHomeContent"]);
const results=[]; async function test(name,fn){ await fn(); results.push(name); }
const NextResponse={json:(body,opts)=>({status:opts?.status||200,body}),redirect:url=>({status:307,url})};
let calls,reg,capacity,adminTest,reqSerial=0;
function reset(){calls={parse:0,admin:0,early:0,count:0,upload:0,insert:0,webhook:0,email:0,checkout:0,updated:0,paymentEmail:0,query:0};capacity=0;adminTest=false;env.VERCEL_ENV="production";delete env.PHASE_OVERRIDE;delete env.FOREIGN_INVITE_CODES;time=cutoff-1;}
function mkReg(raw={}){return {firstName:"Fixture",lastName:"Synthetic",email:"example@example.invalid",birthYear:"1990",sex:"Férfi",division:"Versenyző",club:"",bodyweight:"85",openerSquat:"150",openerBench:"100",openerDeadlift:"170",mcText:"",notes:"",wantsShirt:false,premiumMedia:false,...raw}}
const getSupabaseAdmin=()=>{calls.admin++; return {from:()=>({
 insert:async row=>{calls.insert++;reg=row;return {error:null}},
 select:()=>({eq:()=>({maybeSingle:async()=>({data:reg,error:null}),eq:()=>({data:[],error:null})})}),
 update:()=>({eq:async()=>{calls.updated++;return {error:null}}})
})}};
const createCheckoutSession=async()=>{calls.checkout++;return "https://checkout.example.invalid/mock"};
const route=load("app/api/register/route.ts",{EVENT,Date:FakeDate,process:fakeProcess,NextResponse,getSupabaseAdmin,...phase,
crypto:{randomUUID:()=> "synthetic-uuid"},buildRegistrationSchema:()=>{calls.parse++;return {schema:{safeParse:data=>({success:true,data})}}},
isEarlySubscriber:async()=>{calls.early++;return true},isAdminTestActive:async()=>adminTest,getRegisteredCount:async()=>{calls.count++;return capacity},
uploadFacePhoto:async()=>{calls.upload++;return "mock.jpg"},generateEditToken:()=> "token-fixture",
sendRegistrationReceivedEmail:async()=>{calls.email++},createCheckoutSession,fetch:async()=>{calls.webhook++;return {ok:true}},
console},["POST"]);
const request=(raw,delay)=>({headers:{get:()=>"ip-"+(++reqSerial)},json:async()=>{if(delay)time+=delay;return raw;}});
async function post(raw,delay){return route.POST(request(raw,delay))}
function assertNoService(){for(const [k,v] of Object.entries(calls))assert.equal(v,0,k+" called");}
(async()=>{
 await test("same absolute instant and displayed last day",()=>{assert.equal(new Date(EVENT.registration.closesAt).toISOString(),"2026-12-31T23:00:00.000Z");assert.equal(Date.parse(EVENT.registration.publicDeadline),cutoff-1);assert.match(fmt.formatDate(EVENT.registration.publicDeadline,"en"),/31 December 2026/);assert.match(fmt.formatDate(EVENT.registration.publicDeadline,"hu"),/december 31/i)});
 await test("before cutoff last millisecond is registration",()=>{assert.equal(phase.registrationClosed(new Date(cutoff-1)),false);assert.equal(phase.getPhase(new Date(cutoff-1)),"registration")});
 await test("exact cutoff closed",()=>{assert.equal(phase.registrationClosed(new Date(cutoff)),true);assert.equal(phase.getPhase(new Date(cutoff)),"closed")});
 await test("after cutoff closed",()=>{assert.equal(phase.getPhase(new Date(cutoff+1)),"closed")});
 await test("production override cannot reopen",()=>{env.PHASE_OVERRIDE="registration";assert.equal(phase.getPhase(new Date(cutoff)),"closed");delete env.PHASE_OVERRIDE});
 await test("preview override cannot reopen either",()=>{env.VERCEL_ENV="preview";env.PHASE_OVERRIDE="registration";assert.equal(phase.getPhase(new Date(cutoff)),"closed");assert.equal(phase.getPhase(new Date(cutoff-1)),"registration");reset()});
 await test("volunteers independently open at midnight",()=>{assert.equal(phase.volunteersOpen(new Date(cutoff-1)),false);assert.equal(phase.volunteersOpen(new Date(cutoff)),true)});
 await test("edit cutoffs unchanged",()=>{assert.equal(EVENT.registration.editClosesAt,"2027-01-30T23:59:00+01:00");assert.equal(EVENT.registration.shirtEditClosesAt,"2027-01-13T23:59:00+01:00");assert.equal(phase.facePhotoEditOpen(new Date(cutoff)),true)});
 for(const locale of ["hu","en"]){
  await test(locale+" countdown targets exclusive gate",()=>{reset();assert.equal(home.getHomeContent("registration",locale).countdown.target,EVENT.registration.closesAt)});
  await test(locale+" closed paid list and volunteers visible",()=>{reset();time=cutoff;const c=home.getHomeContent("closed",locale);assert.equal(c.showLists,true);assert.equal(c.showVolunteerCta,true);assert.equal(c.primaryCta.href,"#lists");assert.equal(c.showSchedule,false)});
  await test(locale+" POST just before cutoff accepted",async()=>{reset();const r=await post(mkReg({locale}));assert.equal(r.status,200);assert.equal(calls.insert,1);assert.equal(calls.checkout,1);assert.equal(reg.status,"pending_payment")});
  await test(locale+" POST exact boundary rejected before services",async()=>{reset();time=cutoff;const r=await post(mkReg({locale,facePhoto:"fixture"}));assert.equal(r.status,403);assert.equal(r.body.error,"registration_closed");assertNoService()});
 }
 await test("POST body crosses midnight after admission",async()=>{reset();const r=await post(mkReg(),5);assert.equal(time,cutoff+4);assert.equal(r.status,200);assert.equal(calls.insert,1);assert.equal(calls.checkout,1)});
 await test("waitlist admitted just before closes even if body crosses",async()=>{reset();capacity=220;const r=await post(mkReg(),5);assert.equal(r.status,200);assert.equal(r.body.waitlisted,true);assert.equal(reg.status,"waitlist");assert.equal(calls.checkout,0)});
 await test("invite + preview + production override rejected after cutoff",async()=>{reset();env.FOREIGN_INVITE_CODES="code";env.PHASE_OVERRIDE="registration";env.VERCEL_ENV="preview";time=cutoff+1;const r=await post(mkReg({locale:"en",inviteCode:"code"}));assert.equal(r.status,403);assertNoService()});
 await test("admin test with invite rejected after cutoff",async()=>{reset();adminTest=true;env.FOREIGN_INVITE_CODES="code";time=cutoff;const r=await post(mkReg({inviteCode:"code"}));assert.equal(r.status,403);assertNoService()});
 await test("honeypot also rejected after cutoff",async()=>{reset();time=cutoff;const r=await post(mkReg({honeypot:"bot"}));assert.equal(r.status,403);assertNoService()});
 await test("paid/pending retry route remains token gated after cutoff",async()=>{
  reset();time=cutoff+1;
  const pay=load("app/api/registration/[id]/pay/route.ts",{EVENT,Date:FakeDate,NextResponse,getSupabaseAdmin,createCheckoutSession},["GET"]);
  const req={headers:{get:()=>"pay"+(++reqSerial)},nextUrl:new URL("https://example.invalid/pay?token=token-fixture")};
  const base={edit_token:"token-fixture",entry_fee:EVENT.fees.entryBase,currency:"HUF",locale:"hu",email:"synthetic@example.invalid",wants_shirt:false,premium_media:false};
  for(const status of ["pending_payment","paid","waitlist","cancelled"]){
    reg={...base,status};calls.checkout=0;const r=await pay.GET(req,{params:Promise.resolve({id:"synthetic-uuid"})});
    assert.equal(r.status,307);assert.equal(calls.checkout,status==="pending_payment"?1:0);
    if(status==="pending_payment")assert.equal(r.url,"https://checkout.example.invalid/mock");
    if(status==="paid")assert.match(r.url,/koszonjuk/);
    if(["cancelled","waitlist"].includes(status))assert.match(r.url,/szerkesztes/);
  }
  reg={...base,status:"pending_payment"};calls.checkout=0;
  const wrongReq={...req,nextUrl:new URL("https://example.invalid/pay?token=bad")};
  const r=await pay.GET(wrongReq,{params:Promise.resolve({id:"synthetic-uuid"})});assert.equal(calls.checkout,0);assert.equal(r.url,EVENT.siteUrl+"/nevezes");
 });
 await test("late payment webhook remains functional for existing pending row",async()=>{
  reset();time=cutoff+5;env.STRIPE_WEBHOOK_SECRET="synthetic";reg={status:"pending_payment",locale:"en",currency:"EUR",id:"synthetic-uuid",edit_token:"fixture",email:"x@example.invalid",first_name:"Fixture"};
  const event={type:"checkout.session.completed",data:{object:{client_reference_id:"synthetic-uuid",id:"checkout-fixture",payment_status:"paid"}}};
  const webhook=load("app/api/stripe/webhook/route.ts",{EVENT,process:fakeProcess,Date:FakeDate,NextResponse,getSupabaseAdmin,getStripe:()=>({webhooks:{constructEvent:()=>event}}),sendPaymentConfirmedEmail:async()=>{calls.paymentEmail++},summaryFromRow:()=>({}),console},["POST"]);
  const r=await webhook.POST({headers:{get:()=>"signature"},text:async()=>""});assert.equal(r.status,200);assert.equal(calls.paymentEmail,1);assert.equal(calls.updated,2);
 });
 for(const path of ["app/nevezes/page.tsx","app/en/nevezes/page.tsx"]){
  await test(path+" dynamic and guarded before admin/invite branches (source)",()=>{const s=source[path];const guard=s.indexOf("if (registrationClosed(now))");assert.ok(guard>0&&guard<s.indexOf('if (phase !== "registration" && (await isAdminTestActive()))'));assert.match(s,/export const dynamic = "force-dynamic"/);assert.match(s,/getPhase\(now\)/)});
 }
 await test("event single-day and labels independent of host timezone",()=>{assert.equal(EVENT.days.length,1);assert.equal(EVENT.days[0].date,"2027-02-13");for(const locale of ["hu","en"])for(const p of ["announced","early-access","registration","closed","live","post"]){const c=home.getHomeContent(p,locale);assert.match(c.dateLabel,locale==="en"?/13 February 2027/:/február 13/i);assert.doesNotMatch(c.dateLabel,/13–14/)}assert.equal(phase.getPhase(new Date("2027-02-13T21:00:00+01:00")),"live");assert.equal(phase.getPhase(new Date("2027-02-13T21:00:00.001+01:00")),"post")});
 console.log(results.length+" tests passed, TZ="+process.env.TZ);console.log(results.join("\n"));
})().catch(err=>{console.error(err);process.exit(1)});
