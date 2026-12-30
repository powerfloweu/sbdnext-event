const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
let now = Date.parse("2026-12-31T23:00:00Z");
class TestDate extends Date {
  constructor(...args) { super(...(args.length ? args : [now])); }
  static now() { return now; }
}
const modules = new Map();
const records = new Map();
let calls = 0, mode = "ok";
const server = {
  getSupabaseAdmin() {
    if (mode === "missing") return null;
    if (mode === "constructor") throw Error("bad configuration");
    return { from(table) {
      assert.equal(table, "volunteer_signups");
      return { async upsert(row, options) {
        calls++;
        assert.deepEqual(JSON.parse(JSON.stringify(options)), {onConflict:"submission_key",ignoreDuplicates:true});
        if (mode === "throw") throw Error("offline");
        if (mode === "error") return {error:{code:"mock"}};
        if (!records.has(row.submission_key)) records.set(row.submission_key, row);
        return {error:null};
      }};
    }};
  }
};
function load(filename) {
  if (modules.has(filename)) return modules.get(filename).exports;
  const mod = {exports:{}};
  modules.set(filename,mod);
  const compiled = ts.transpileModule(fs.readFileSync(filename,"utf8"), {
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}
  }).outputText;
  const req = name => {
    if(name==="next/server") return {NextResponse:{json:(body,init)=>({status:init?.status??200,body})}};
    if(name==="@/lib/supabase/server") return server;
    if(name.startsWith("@/")) return load(path.join(process.cwd(), name.slice(2)+".ts"));
    return require(name);
  };
  vm.runInNewContext(compiled, {require:req,module:mod,exports:mod.exports, Date:TestDate,process:{env:{NODE_ENV:"production",PHASE_OVERRIDE:"registration"}},console:{error:()=>{}}},{filename});
  return mod.exports;
}
async function run(){
 const {EVENT}=load(path.join(process.cwd(),"config/event.ts"));
 const {POST}=load(path.join(process.cwd(),"app/api/volunteer/route.ts"));
 const {volunteersOpen,registrationClosed}=load(path.join(process.cwd(),"lib/phase.ts"));
 const open=Date.parse(EVENT.volunteers.opensAt), close=Date.parse(EVENT.volunteers.closesAt);
 assert.equal(open,Date.parse("2026-12-31T23:00:00Z"));
 assert.equal(EVENT.days.length,1); assert.equal(EVENT.days[0].date,"2027-02-13");
 const data={name:"  Fictional Volunteer  ",email:"  DEMO@EXAMPLE.INVALID  ",day14:true,position:"terelő",shirtCut:EVENT.shirt.cuts[0],shirtSize:EVENT.shirt.sizes[0],honeypot:""};
 async function check(label,expected,payload=data,extra={}){
  const before=calls;
  const response=await POST({json:async()=>{if(extra.invalid)throw Error("bad JSON");return payload}});
  assert.equal(response.status,expected,label);
  assert.equal(response.body.ok,expected===200,label);
  if(extra.noWrite)assert.equal(calls,before,label+" no write");
  console.log("PASS",label);
 }
 now=open-1; assert.equal(volunteersOpen(),false); assert.equal(registrationClosed(),false); await check("one ms before open",403,data,{noWrite:true});
 now=open; assert.equal(volunteersOpen(),true);assert.equal(registrationClosed(),true); await check("exact open",200);
 await check("normalized retry",200,{...data,name:"Fictional Volunteer",email:"demo@example.invalid"}); assert.equal(records.size,1);
 let row=[...records.values()][0]; assert.equal(row.name,"Fictional Volunteer");assert.equal(row.email,"demo@example.invalid");assert.equal(row.event_date,"2027-02-13");assert.equal(row.full_day,true);assert.match(row.submission_key,/^[0-9a-f]{64}$/);assert.equal(row.event_slug,EVENT.slug);
 await check("changed preference distinct",200,{...data,position:"admin"});assert.equal(records.size,2);
 await check("invalid JSON",400,data,{invalid:true,noWrite:true});
 await check("missing email",400,{...data,email:""},{noWrite:true});
 await check("invalid position",400,{...data,position:"unknown"},{noWrite:true});
 await check("invalid size",400,{...data,shirtSize:"unknown"},{noWrite:true});
 await check("unconfirmed full day",400,{...data,day14:false},{noWrite:true});
 await check("honeypot",400,{...data,honeypot:"bot"},{noWrite:true});
 mode="missing";await check("missing database",503,data,{noWrite:true});
 mode="constructor";await check("malformed database configuration",503,data,{noWrite:true});
 mode="error";await check("database error",503);
 mode="throw";await check("database throws",503);
 mode="ok";now=close-1;await check("one ms before close",200);
 now=close;await check("exact close",403,data,{noWrite:true});
 console.log("Verified blank or failed storage never reports success; no real data touched.");
}
run().catch(e=>{console.error(e);process.exitCode=1;});
