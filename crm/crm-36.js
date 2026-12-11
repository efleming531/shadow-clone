/* ---------- Hiring (crm-36.js) ----------
   Hiring tab for owners/admins and the Ops manager role (team_members.role = "ops").
   Tables: hiring_candidates (one row per applicant, answers/scores in data jsonb, stage_at = when each
   stage was reached), hiring_activity (notes, calls, stage changes), hiring_config ("main" = question
   lists, playbook, offer-approval mode; "avail" = interview availability), hiring_spend (Eric only).
   Resumes go to the private "hiring" storage bucket.
   The database enforces: only owners/admins approve offers; an offer can't be sent without approval
   while approval is required (mode "auto" = until 5 hires); "Not a fit" needs a reason.
   No texting yet: Call / Text buttons open the phone and log the touch. Hooks for automation later:
     window.yuzuHiring.onStage.push(fn(candidate, from, to))   runs after every stage change
     window.yuzuHiring.sendText = async (candidate, body) => {...}  if set, Text sends through it
   Ops manager visibility: no leads (database), no Settings/commission rates (database), and only
   Hiring / Jobs / Installer info / Troubleshooting / calendar tabs (below). */
(function(){
  if(typeof setView!=="function"||typeof renderAll!=="function")return;
  const HOOKS=window.yuzuHiring=window.yuzuHiring||{onStage:[],sendText:null};
  TAB_NAMES.hiring="Hiring";
  const OPS_OK=/^(hiring|jobs|crew|fix|cal|calendar|install|installs|schedule|stock|inventory|training)$/;
  function fixTabs(){
    ["owner","admin"].forEach(r=>{const a=ROLE_TABS[r];if(a&&!a.includes("hiring"))a.push("hiring")});
    const o=ROLE_TABS.ops;if(!o)return;
    const keep=["hiring",...o.filter(k=>k!=="hiring"&&OPS_OK.test(k))];
    if(o.length!==keep.length||o.some((k,i)=>k!==keep[i]))o.splice(0,o.length,...keep);
    ROLE_PIPES.ops=[];
  }
  fixTabs();setTimeout(fixTabs,1200);setTimeout(fixTabs,4000);
  if(typeof renderTabs==="function"){const _rt=renderTabs;renderTabs=function(){fixTabs();return _rt.apply(this,arguments)}}
  document.querySelector("main").insertAdjacentHTML("beforeend",'<section id="v-hiring" hidden></section>');

  /* ---------- question lists (defaults; Eric edits them in Hiring > Settings) ---------- */
  const DEF={installer:{
    phone:[
      {k:"work",q:"What are you doing for work right now?",good:"Working now or recently, and can explain any gaps."},
      {k:"ladder",q:"What's the highest you've worked on a ladder or a roof?",good:"Comfortable on a two-story roofline and a 28–32 ft extension ladder."},
      {k:"ride",q:"Do you have your own ride and a valid driver's license?",good:"Yes to both. Reliable car, valid license."},
      {k:"cold",q:"Some jobs run 2 days and we work in the cold. Is that OK?",good:"Yes, without hesitating."},
      {k:"area",q:"Where do you live? We work within about an hour of Turnersville.",good:"Within about 1 hour of Turnersville."},
      {k:"days",q:"When can you start, and are there days you can't work?",good:"Can start within 2 weeks and is open most weekdays."},
      {k:"bg",q:"We run a background check. Anything we should know?",good:"Clear, or upfront about it."},
      {k:"pay",q:"Pay is per foot plus bonuses. Does that work for you?",good:"Yes. Motivated to earn more by doing more."}],
    phonePass:"Pass = good on a ladder, has a ride, OK with cold and 2-day jobs, and was awake and polite on the call.",
    interview:[
      {k:"work",name:"Work history",cat:"Reliability",good:"Good: owns their part, tells specific stories, stayed 6+ months. Bad: every boss was the problem.",qs:[
        {k:"last2",q:"Walk me through your last 2 jobs. Why did you leave each one?"},
        {k:"longest",q:"What's the longest you've held a job, and what kept you there?"},
        {k:"boss",q:"What would your last boss say you're best at, and what you need to work on?"}]},
      {k:"skills",name:"Heights and hands",cat:"Skills",good:"Good: brings up ladder safety without being asked, has used tools. Not knowing lighting is fine.",qs:[
        {k:"hardest",q:"What's the hardest thing you've built, fixed or installed?"},
        {k:"uneven",q:"How do you set up a ladder on uneven or sloped ground?"},
        {k:"tools",q:"Have you used a drill, a stapler, or done any wiring?"}]},
      {k:"quality",name:"Quality and detail",cat:"Quality",good:"Right answer: fix it, every time.",qs:[
        {k:"redo",q:"Tell me about a time you had to redo your own work."},
        {k:"crooked",q:"It's the end of a 10-hour day and you notice a crooked piece of track. What do you do?"},
        {k:"leave",q:"How do you leave a jobsite?"}]},
      {k:"customer",name:"Customer presence",cat:"Customer",good:"Good: polite and calm, brings in the lead or Eric on complaints, open to reviews and content (they're bonuses).",qs:[
        {k:"questions",q:"A homeowner comes out with a lot of questions while you're working. What do you do?"},
        {k:"unhappy",q:"The homeowner is unhappy with how a corner looks. What do you do?"},
        {k:"review",q:"Would you be comfortable asking for a Google review or filming a quick video? (Both pay bonuses.)"}]},
      {k:"attitude",name:"Coachability and drive",cat:"Attitude",good:"Good: wants to learn and move up, not defensive.",qs:[
        {k:"corrected",q:"Tell me about a time you got corrected on a job. How did you take it?"},
        {k:"year",q:"Where do you want to be a year from now?"},
        {k:"lead",q:"What would it take for you to become a Lead Installer?"}]}],
    close:"What questions do you have for us?",
    working:[
      {k:"ontime",t:"Showed up on time"},{k:"ladder",t:"Set up the ladder safely"},{k:"instr",t:"Followed instructions the first time"},
      {k:"asks",t:"Asked questions when unsure"},{k:"pace",t:"Kept pace with the crew"},{k:"clean",t:"Kept the work and site clean"},
      {k:"correct",t:"Took correction well"},{k:"home",t:"Handled the homeowner well"}],
    notFit:["Failed phone screen","No ride or license","Not OK with heights","Too far away","Availability doesn't work","Background check","Pay didn't work","No-show","Interview score too low","Failed working interview","Took another job","Other"],
    onboard:[
      {k:"paper",t:"Paperwork done (W-9 / new hire forms)"},{k:"agree",t:"Installer agreement signed"},{k:"bg",t:"Background check cleared"},
      {k:"license",t:"Copy of driver's license"},{k:"crm",t:"CRM login created"},{k:"bosso",t:"Bosso app installed"},
      {k:"shirt",t:"Shirt / hoodie handed out"},{k:"group",t:"Added to the crew group text"}],
    skills:[
      {k:"ladder",t:"Ladder setup and safety"},{k:"measure",t:"Measures and plans a run"},{k:"track",t:"Installs track straight and level"},
      {k:"cut",t:"Cuts and joins track cleanly"},{k:"lights",t:"Mounts lights evenly and fully seated"},{k:"wiring",t:"Runs and hides wiring"},
      {k:"inject",t:"Power injection at least every 50 lights"},{k:"seal",t:"Seals every hole"},{k:"ctrl",t:"Mounts the controller in a good spot"},
      {k:"pair",t:"Pairs the controller on 2.4GHz"},{k:"app",t:"Sets light counts in the app"},{k:"test",t:"Tests every section"},
      {k:"walk",t:"Homeowner walkthrough"},{k:"clean",t:"Jobsite cleanup and job photos"}]
  }};
  const EMPTY_ROLE={phone:[],phonePass:"",interview:[],close:"",working:[],notFit:DEF.installer.notFit,onboard:[],skills:[]};
  const ROLES_H=[["installer","Installer"],["setter","Setter"],["closer","Closer"]];
  const SOURCES_H=["Indeed","Referral","Careers form","Facebook","Craigslist","Other"];
  const STAGES=[["new","New applicant","#8fb8e8"],["contacted","Contacted","#9fc6ef"],["screened","Phone screened","#b9a3e8"],["booked","Interview booked","#c9a3ff"],["interviewed","Interviewed","#e9b85c"],["wi_booked","Working interview booked","#f0b35a"],["scored","Scored","#fbe3a8"],["offer","Offer sent","#d8e8a0"],["hired","Hired","#8fd19e"],["training","In training","#6fc28a"]];
  const EXITS=[["notfit","Not a fit","#ef7d6b"],["ghosted","Ghosted","#a39d92"]];
  const ALLST=[...STAGES,...EXITS],SN=Object.fromEntries(ALLST.map(s=>[s[0],s[1]])),SC=Object.fromEntries(ALLST.map(s=>[s[0],s[2]]));
  const IDX=Object.fromEntries(STAGES.map((s,i)=>[s[0],i]));
  const EARLY=["new","contacted","screened","booked"];
  const TURNERSVILLE={lat:39.7735,lng:-75.0510};

  /* ---------- state ---------- */
  let cands=[],cfg={main:{},avail:{}},loaded=false,loading=false,msg="",sub="today",roleF="installer",openId=null,acts={},saveT={},msub="all";
  let installs=null,spend=[],mic=null,micPath=null,dragId=null,editRole="installer",showPlay=false,resumeUrl={};
  const admin=()=>isAdmin();
  const Q=r=>{const c=(cfg.main.questions||{})[r];return c?{...EMPTY_ROLE,...c}:(DEF[r]||EMPTY_ROLE)};
  const get=(o,p)=>p.split(".").reduce((x,k)=>x==null?x:x[k],o);
  const set=(o,p,v)=>{const ks=p.split(".");let x=o;ks.slice(0,-1).forEach(k=>{if(x[k]==null||typeof x[k]!=="object")x[k]={};x=x[k]});x[ks[ks.length-1]]=v};
  const C=id=>cands.find(c=>c.id===id);
  const nm=e=>{const t=(team||[]).find(t=>t.email===e);return t?(t.name||e.split("@")[0]):String(e||"").split("@")[0]};
  const etDay=t=>new Date(t).toLocaleDateString("en-CA",{timeZone:"America/New_York"});
  const today=()=>etDay(Date.now());
  const addDays=(d,n)=>{const x=new Date(d+"T12:00:00Z");x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
  const hrs=ms=>ms/36e5;
  const ago=t=>{const h=hrs(Date.now()-new Date(t));return h<1?Math.max(1,Math.round(h*60))+"m":h<48?Math.round(h)+"h":Math.round(h/24)+"d"};
  const late=c=>EARLY.includes(c.stage)&&hrs(Date.now()-new Date(c.stage_changed_at))>=48;
  const tel=p=>String(p||"").replace(/[^\d+]/g,"");
  const MIC='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';

  document.head.insertAdjacentHTML("beforeend",`<style>
  body.hr-ops #newBtn,body.hr-ops #kpis{display:none!important}
  #v-hiring{display:grid;gap:12px}#v-hiring[hidden]{display:none!important}
  .hr-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .hr-top .pills{flex:1}
  .hr-play{background:var(--glow-soft);border:1px solid rgba(251,227,168,.3);border-radius:12px;padding:10px 14px;display:grid;gap:8px}
  .hr-play .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
  .hr-play b{font-family:var(--display)}
  .hr-play pre{white-space:pre-wrap;font:inherit;font-size:14px;margin:0;color:var(--ink);max-height:60vh;overflow:auto}
  .hr-board{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(220px,1fr);gap:10px;overflow-x:auto;padding-bottom:8px}
  .hr-board .col.drop{border-color:var(--glow)}
  .hr-card.red{border-color:rgba(239,125,107,.65);background:linear-gradient(180deg,rgba(239,125,107,.10),var(--raise))}
  .hr-card .sc{margin-left:auto;font-family:var(--display);font-weight:700;color:var(--ink)}
  .hr-exits{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  @media (max-width:1000px){.hr-board{grid-auto-flow:row;grid-auto-columns:auto;overflow:visible}.hr-board .col:not(.active){display:none}.hr-exits{grid-template-columns:1fr}}
  .hr-today{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px}
  .hr-today .panel .hd h2 .n{color:var(--glow);margin-left:6px}
  .hr-sheet{width:min(1040px,100%)}
  .hr-body{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:0;align-items:start}
  .hr-main{padding:16px 18px;display:grid;gap:22px;min-width:0}
  .hr-side{border-left:1px solid var(--line);padding:16px;display:grid;grid-template-columns:minmax(0,1fr);gap:10px;align-content:start;position:sticky;top:108px;max-height:calc(100vh - 108px);overflow:auto}
  @media (max-width:860px){.hr-body{grid-template-columns:1fr}.hr-side{border-left:0;border-top:1px solid var(--line);position:static;max-height:none}}
  .hr-sheet .sh{flex-wrap:wrap;row-gap:8px}.hr-jump{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;flex-basis:100%;margin:0 -2px}
  .hr-main fieldset,.hr-side{scroll-margin-top:120px}
  .hr-jump::-webkit-scrollbar{display:none}
  .hr-q{display:grid;gap:5px}
  .hr-qt{font-weight:600;font-size:14px}
  .hr-ab{display:flex;gap:6px;align-items:flex-start}
  .hr-ab textarea{flex:1;min-width:0;background:var(--raise);border:1px solid var(--line);border-radius:9px;padding:9px 10px;min-height:56px;resize:vertical}
  .hr-mic{flex:none;width:40px;height:40px;border-radius:10px;border:1px solid var(--line);background:var(--raise);display:grid;place-items:center;cursor:pointer;color:var(--mute)}
  .hr-mic.on{color:#1a1408;background:var(--bad);border-color:var(--bad);animation:hrp 1s infinite}
  @keyframes hrp{50%{opacity:.6}}
  .hr-good{font-size:12px;color:var(--faint)}
  .hr-pf{display:flex;gap:4px}
  .hr-pf button{border:1px solid var(--line);background:var(--raise);border-radius:8px;padding:4px 10px;font-size:12px;font-weight:700;cursor:pointer;color:var(--mute)}
  .hr-pf button[aria-pressed=true][data-v=pass]{background:rgba(143,209,158,.18);color:var(--ok);border-color:rgba(143,209,158,.5)}
  .hr-pf button[aria-pressed=true][data-v=fail]{background:rgba(239,125,107,.16);color:var(--bad);border-color:rgba(239,125,107,.5)}
  .hr-grp{background:var(--raise);border:1px solid var(--line);border-radius:12px;padding:12px;display:grid;gap:12px}
  .hr-grp .gh{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
  .hr-grp .gh b{font-family:var(--display);font-size:15px}
  .hr-grp .hr-ab textarea{background:var(--panel)}
  .hr-score{display:flex;gap:4px;margin-left:auto}
  .hr-score button{width:34px;height:34px;border-radius:9px;border:1px solid var(--line);background:var(--panel);font-weight:700;cursor:pointer;color:var(--mute)}
  .hr-score button[aria-pressed=true]{background:var(--glow);color:#1a1408;border-color:var(--glow)}
  .hr-score button.low[aria-pressed=true]{background:var(--bad);border-color:var(--bad)}
  .hr-tot{display:flex;gap:14px;align-items:baseline;flex-wrap:wrap}
  .hr-tot b{font-family:var(--display);font-size:34px;font-variant-numeric:tabular-nums;color:var(--glow)}
  .hr-ck{display:flex;gap:10px;align-items:flex-start;background:var(--raise);border:1px solid var(--line);border-radius:10px;padding:10px 12px;cursor:pointer;font-size:14px}
  .hr-ck input{width:20px;height:20px;accent-color:var(--glow);flex:none;margin:0}
  .hr-ck:has(input:checked){border-color:rgba(143,209,158,.45)}
  .hr-cks{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}
  .hr-log{display:grid;gap:8px}
  .hr-log div{font-size:13px;border-left:2px solid var(--line);padding-left:10px;overflow-wrap:anywhere}
  .hr-log div.stage{border-left-color:var(--glow)}
  .hr-log div.call{border-left-color:var(--info)}
  .hr-log time{display:block;font-size:11px;color:var(--faint)}
  .hr-slots{display:flex;gap:6px;flex-wrap:wrap}
  .hr-slots button{border:1px solid var(--line);background:var(--raise);border-radius:8px;padding:6px 10px;font-size:13px;font-weight:600;cursor:pointer}
  .hr-slots button[aria-pressed=true]{border-color:var(--glow);background:var(--glow-soft);color:var(--glow)}
  .hr-slots button[disabled]{opacity:.35;cursor:default;text-decoration:line-through}
  .hr-day{display:grid;grid-template-columns:110px 1fr;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}
  .hr-day:last-child{border-bottom:0}
  .hr-rng{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
  .hr-rng input{background:var(--raise);border:1px solid var(--line);border-radius:8px;padding:6px 8px}
  .hr-ed{display:grid;gap:8px}
  .hr-edrow{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:start;background:var(--raise);border:1px solid var(--line);border-radius:10px;padding:8px}
  .hr-edrow .mv{display:grid;gap:2px}
  .hr-edrow .mv button,.hr-edrow .del{border:1px solid var(--line);background:var(--panel);border-radius:6px;width:28px;height:24px;cursor:pointer;font-size:12px}
  .hr-edrow .fs{display:grid;gap:6px;min-width:0}
  .hr-edrow input,.hr-edrow textarea{width:100%;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:7px 9px;min-width:0}
  .hr-edrow textarea{min-height:44px;resize:vertical;font-size:13px}
  .hr-edrow .hr-ed{margin-top:4px;padding-left:8px;border-left:2px solid var(--line)}
  .hr-flag{color:var(--bad);font-weight:700}
  .hr-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}
  .hr-bar{height:8px;border-radius:4px;background:var(--line);overflow:hidden;min-width:60px}
  .hr-bar i{display:block;height:100%;background:var(--glow)}
  .hr-res{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .hr-res a{color:var(--glow)}
  #v-hiring a.btn,#hrRoot a.btn{color:inherit;text-decoration:none}
  </style>`);

  /* ---------- data ---------- */
  async function load(){
    if(loading)return;loading=true;
    const [a,b]=await Promise.all([db.from("hiring_candidates").select("*").order("created_at",{ascending:false}),db.from("hiring_config").select("*")]);
    loading=false;
    if(a.error){msg="Couldn't load hiring: "+a.error.message}else{msg="";cands=a.data||[]}
    (b.data||[]).forEach(r=>{cfg[r.id]=r.data||{}});
    if(admin()){const s=await db.from("hiring_spend").select("*").order("month",{ascending:false});spend=s.data||[]}
    loaded=true;if(view==="hiring")render();if(openId)sheet();
  }
  async function loadActs(id){
    const {data}=await db.from("hiring_activity").select("*").eq("candidate_id",id).order("at",{ascending:false}).limit(200);
    acts[id]=data||[];if(openId===id)renderLog();
  }
  async function loadInstalls(){
    const {data}=await db.from("installs").select("id,day,slot,customer,town,crew,status").gte("day",addDays(today(),-1)).order("day",{ascending:true});
    installs=(data||[]).filter(x=>x.status!=="cancelled");if(openId)sheet();
  }
  function patch(c,fields,now_){
    clearTimeout(saveT[c.id]);
    const go=async()=>{
      const row={data:c.data,...(fields||{})};
      const {data,error}=await db.from("hiring_candidates").update(row).eq("id",c.id).select().single();
      if(error){toast(cleanErr(error));return false}
      // keep what the person is typing; take server-owned fields
      const x=C(c.id);if(x&&data){x.stage_at=data.stage_at;x.stage_changed_at=data.stage_changed_at;x.first_contact_at=data.first_contact_at;x.updated_at=data.updated_at;
        if(data.data&&data.data.decision){x.data.decision=x.data.decision||{};x.data.decision.approval=data.data.decision.approval;x.data.decision.approvedBy=data.data.decision.approvedBy}}
      return true;
    };
    if(now_)return go();
    saveT[c.id]=setTimeout(go,700);return Promise.resolve(true);
  }
  const cleanErr=e=>String((e&&e.message)||e||"Couldn't save").replace(/^.*?exception:\s*/i,"");
  async function logAct(c,kind,body,meta){
    const {data,error}=await db.from("hiring_activity").insert({candidate_id:c.id,by:me,kind,body,meta:meta||{}}).select().single();
    if(error){toast(cleanErr(error));return}
    (acts[c.id]=acts[c.id]||[]).unshift(data);if(openId===c.id)renderLog();
  }
  async function setStage(c,to,reason){
    if(c.stage===to)return true;
    const from=c.stage;
    if(to==="notfit"&&!reason){askNotFit(c);return false}
    const {data,error}=await db.from("hiring_candidates").update({stage:to,exit_reason:to==="notfit"?reason:c.exit_reason,data:c.data}).eq("id",c.id).select().single();
    if(error){toast(cleanErr(error));return false}
    Object.assign(c,{stage:data.stage,stage_at:data.stage_at,stage_changed_at:data.stage_changed_at,first_contact_at:data.first_contact_at,exit_reason:data.exit_reason});
    toast(`${c.name}: ${SN[to]}`);
    (HOOKS.onStage||[]).forEach(fn=>{try{fn(c,from,to)}catch(e){console.error(e)}});
    loadActs(c.id);render();if(openId===c.id)sheet();
    return true;
  }
  // move forward automatically when something happens (never backwards, never out of an exit column)
  function bump(c,to){if(IDX[to]==null||IDX[c.stage]==null)return;if(IDX[to]>IDX[c.stage])setStage(c,to)}

  /* ---------- scoring ---------- */
  function scores(c){
    const q=Q(c.role),d=c.data||{},g=get(d,"interview.groups")||{};
    const parts=q.interview.map(x=>({k:x.k,n:x.cat||x.name,v:+(g[x.k]||{}).score||0}));
    parts.push({k:"working",n:"Working interview",v:+get(d,"working.score")||0});
    const done=parts.filter(p=>p.v).length,total=parts.reduce((s,p)=>s+p.v,0),max=parts.length*5;
    const low=parts.filter(p=>p.v&&p.v<3);
    const need=Math.round(max*20/30);
    return {parts,done,total,max,low,need,complete:done===parts.length&&parts.length>1,meets:done===parts.length&&total>=need&&!low.length};
  }
  const approvalNeeded=()=>{const m=cfg.main.approval||"auto";if(m==="on")return true;if(m==="off")return false;return cands.filter(c=>c.stage_at&&c.stage_at.hired).length<5};

  /* ---------- availability ---------- */
  const DOW=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const av=()=>cfg.avail||{};
  const slotMin=()=>+av().slot||30;
  function rangesFor(day){const o=(av().overrides||{})[day];if(o)return o.off?[]:(o.r||[]);const dw=new Date(day+"T12:00:00Z").getUTCDay();return ((av().days||{})[dw])||[]}
  const toMin=s=>{const [h,m]=String(s).split(":").map(Number);return h*60+(m||0)};
  const fromMin=n=>String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
  const fmtT=hm=>{const [h,m]=hm.split(":").map(Number);return `${(h%12)||12}${m?":"+String(m).padStart(2,"0"):""}${h<12?"am":"pm"}`};
  const localISO=(day,hm)=>{const d=new Date(`${day}T${hm}:00`);return d.toISOString()};
  function slotsFor(day,exceptId){
    const taken=new Set(cands.filter(c=>c.id!==exceptId&&get(c.data,"interview.at")&&get(c.data,"interview.attended")!=="noshow"&&!["notfit","ghosted"].includes(c.stage)).map(c=>new Date(c.data.interview.at).getTime()));
    const out=[];const step=slotMin();
    rangesFor(day).forEach(r=>{for(let t=toMin(r.s);t+step<=toMin(r.e);t+=step){const hm=fromMin(t),iso=localISO(day,hm);out.push({hm,iso,taken:taken.has(new Date(iso).getTime()),past:new Date(iso)<new Date()})}});
    return out;
  }

  /* ---------- top-level render ---------- */
  function render(){
    const v=$("#v-hiring");if(!v||view!=="hiring")return;
    if(!loaded){v.innerHTML='<div class="empty">Loading hiring…</div>';load();return}
    const subs=[["today","Today"],["board","Pipeline"],["cal","Interview calendar"],["metrics","Metrics"],...(admin()?[["settings","Settings"]]:[])];
    const pb=cfg.main.playbook||{};
    v.innerHTML=`${playbookHTML(pb)}
      <div class="hr-top"><div class="pills">${subs.map(([k,n])=>`<button class="pill" data-hr-sub="${k}" aria-pressed="${sub===k}">${n}</button>`).join("")}</div>
        <button class="btn primary" data-hr="new">+ Candidate</button></div>
      ${msg?`<div class="empty">${esc(msg)}</div>`:sub==="today"?todayHTML():sub==="board"?boardHTML():sub==="cal"?calHTML():sub==="metrics"?metricsHTML():settingsHTML()}`;
  }
  function playbookHTML(pb){
    const has=pb.text||pb.url;
    if(!has&&!admin())return "";
    return `<div class="hr-play"><div class="row"><b>📌 Hiring playbook</b><span class="hint">Interview script, scorecard and training plan</span>
      <span style="margin-left:auto;display:flex;gap:6px">${pb.url?`<a class="btn sm" href="${esc(pb.url)}" target="_blank" rel="noopener">Open ↗</a>`:""}${pb.text?`<button class="btn sm ghost" data-hr="play">${showPlay?"Hide":"Read"}</button>`:""}${admin()?`<button class="btn sm ghost" data-hr-sub="settings">${has?"Edit":"Add it"}</button>`:""}</span></div>
      ${!has?`<div class="hint">Paste the playbook or a link to it in Settings and it pins here for Nick.</div>`:""}
      ${showPlay&&pb.text?`<pre>${esc(pb.text)}</pre>`:""}</div>`;
  }

  /* ---------- Today ---------- */
  function todayHTML(){
    const t=today(),wkEnd=addDays(t,6),live=cands.filter(c=>!["notfit","ghosted"].includes(c.stage));
    const calls=live.filter(c=>["new","contacted"].includes(c.stage)&&get(c.data,"phone.result")!=="pass").sort((a,b)=>String(a.stage_changed_at).localeCompare(b.stage_changed_at));
    const ints=live.filter(c=>get(c.data,"interview.at")&&etDay(c.data.interview.at)===t).sort((a,b)=>a.data.interview.at.localeCompare(b.data.interview.at));
    const wis=live.filter(c=>{const d=get(c.data,"working.at");return d&&d>=t&&d<=wkEnd}).sort((a,b)=>a.data.working.at.localeCompare(b.data.working.at));
    const unscored=live.filter(c=>{const s=scores(c),att=get(c.data,"interview.attended");const intDone=att==="yes"||att==="late";const wiPast=get(c.data,"working.at")&&c.data.working.at<t;
      return (intDone&&Q(c.role).interview.some(g=>!+get(c.data,`interview.groups.${g.k}.score`)))||(wiPast&&!+get(c.data,"working.score"))||(["interviewed","wi_booked","scored"].includes(c.stage)&&s.complete&&!get(c.data,"decision.decision"))});
    const offers=live.filter(c=>get(c.data,"decision.approval")==="pending");
    const row=(c,right)=>`<button class="dlrow" data-hr-open="${esc(c.id)}"><span class="dln">${esc(c.name)}</span><span class="dlm"><span class="tag" style="color:${SC[c.stage]}">${SN[c.stage]}</span>${late(c)?'<span class="tag late">48h+</span>':""}<span class="hint">${esc(right||"")}</span></span></button>`;
    const box=(title,list,fn,empty)=>`<div class="panel"><div class="hd"><h2>${title}<span class="n">${list.length}</span></h2></div>${list.length?`<div class="dl">${list.map(fn).join("")}</div>`:`<div class="empty" style="padding:22px">${empty}</div>`}</div>`;
    return `<div class="hr-today">
      ${box("Calls to make",calls,c=>row(c,`${c.phone||"no phone"} · ${get(c.data,"phone.attempts")?get(c.data,"phone.attempts")+" tries · ":""}waiting ${ago(c.stage_changed_at)}`),"Nobody waiting on a call.")}
      ${box("Interviews today",ints,c=>row(c,new Date(c.data.interview.at).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"})),"No interviews today.")}
      ${box("Working interviews this week",wis,c=>row(c,fmtDate(c.data.working.at)+(c.data.working.job?" · "+c.data.working.job:"")),"None booked this week.")}
      ${box("Need scoring",unscored,c=>row(c,`${scores(c).done}/${scores(c).parts.length} scored`),"Everyone's scored.")}
      ${box("Offers waiting on Eric",offers,c=>row(c,`${scores(c).total}/${scores(c).max} · asked ${fmtDate(get(c.data,"decision.requested"))}`),"Nothing waiting.")}
    </div>`;
  }

  /* ---------- Pipeline board ---------- */
  let activeCol="new";
  function cardHTML(c){
    const s=scores(c),bits=[];
    if(get(c.data,"interview.at")&&["booked"].includes(c.stage))bits.push(fmtAppt(c.data.interview.at));
    else if(get(c.data,"working.at")&&c.stage==="wi_booked")bits.push("WI "+fmtDate(c.data.working.at));
    else bits.push(ago(c.stage_changed_at)+" in stage");
    return `<button class="card hr-card ${late(c)?"red":""}" data-hr-open="${esc(c.id)}" draggable="true" data-hr-drag="${esc(c.id)}">
      <div class="nm"><span class="dot" style="background:${SC[c.stage]}"></span><span>${esc(c.name)}</span></div>
      <div class="addr">${esc([c.town,c.distance_mi?`≈${Math.round(c.distance_mi)} mi`:""].filter(Boolean).join(" · ")||c.phone||"")}</div>
      <div class="meta"><span class="tag">${esc(c.source)}</span>${late(c)?'<span class="tag late">48h+</span>':""}${get(c.data,"decision.approval")==="pending"?'<span class="tag ref">Eric to approve</span>':""}${c.stage==="notfit"&&c.exit_reason?`<span class="hint">${esc(c.exit_reason)}</span>`:""}<span>${esc(bits.join(" · "))}</span>${s.done?`<span class="sc">${s.total}/${s.max}</span>`:""}</div></button>`;
  }
  function boardHTML(){
    const list=cands.filter(c=>c.role===roleF);
    const by=Object.fromEntries(ALLST.map(s=>[s[0],[]]));list.forEach(c=>(by[c.stage]||by.new).push(c));
    Object.values(by).forEach(a=>a.sort((x,y)=>String(x.stage_changed_at).localeCompare(y.stage_changed_at)));
    const col=([k,n,c])=>`<div class="col ${k===activeCol?"active":""}" data-hr-col="${k}"><h3><span class="dot" style="background:${c}"></span>${n}<span class="n">${by[k].length}</span></h3><div class="cards">${by[k].length?by[k].map(cardHTML).join(""):'<div class="empty-col">Nobody here.</div>'}</div></div>`;
    const noContent=roleF!=="installer"&&!Q(roleF).phone.length;
    return `<div class="hr-top"><div class="pills">${ROLES_H.map(([k,n])=>`<button class="pill" data-hr-role="${k}" aria-pressed="${roleF===k}">${n} <span class="hint">${cands.filter(c=>c.role===k&&!["notfit","ghosted"].includes(c.stage)).length}</span></button>`).join("")}</div>
      <span class="hint">Red = sitting in the first 4 stages for 48+ hours.${matchMedia("(min-width:1001px)").matches?" Drag a card to move it.":""}</span></div>
      ${noContent?`<div class="banner">${ROLES_H.find(r=>r[0]===roleF)[1]} hiring doesn't have questions yet. Add them in Settings when you're ready.</div>`:""}
      <div class="chips" style="display:${matchMedia("(max-width:1000px)").matches?"flex":"none"}">${ALLST.map(([k,n,c])=>`<button class="chip" data-hr-col-pick="${k}" aria-pressed="${k===activeCol}"><span class="dot" style="background:${c}"></span>${n}<span class="n">${by[k].length}</span></button>`).join("")}</div>
      <div class="hr-board">${STAGES.map(col).join("")}</div>
      <div class="hr-exits hr-board" style="grid-auto-flow:row">${EXITS.map(col).join("")}</div>`;
  }

  /* ---------- Interview calendar + availability ---------- */
  function calHTML(){
    const a=av(),days=a.days||{},t=today();
    const up=[];
    cands.forEach(c=>{const i=get(c.data,"interview.at");if(i&&etDay(i)>=t&&!["notfit","ghosted"].includes(c.stage))up.push({day:etDay(i),when:i,c,kind:"Interview",sub:new Date(i).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"})});
      const w=get(c.data,"working.at");if(w&&w>=t&&!["notfit","ghosted"].includes(c.stage))up.push({day:w,when:w+"T07",c,kind:"Working interview",sub:c.data.working.job||""})});
    up.sort((x,y)=>x.when.localeCompare(y.when));
    const g={};up.forEach(u=>(g[u.day]=g[u.day]||[]).push(u));
    const ov=Object.entries(a.overrides||{}).filter(([d])=>d>=t).sort();
    return `<div class="panel"><div class="hd"><h2>Coming up</h2><p>Sit-down interviews and paid working interviews.</p></div>
      ${up.length?Object.entries(g).map(([d,arr])=>`<div class="jb-day" style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--faint);font-weight:700;padding:12px 16px 4px">${esc(fmtAppt(d))}</div><div class="dl">${arr.map(u=>`<button class="dlrow" data-hr-open="${esc(u.c.id)}"><span class="dln">${esc(u.c.name)}</span><span class="dlm"><span class="tag ${u.kind==="Interview"?"ref":""}">${u.kind}</span><span class="hint">${esc(u.sub)}</span></span></button>`).join("")}</div>`).join("")
        :'<div class="empty" style="padding:22px">Nothing booked yet. Book from a candidate\'s Interview section.</div>'}</div>
     <div class="panel"><div class="hd"><h2>Your interview hours</h2><p>The times you can sit down with candidates each week. Booking only offers open slots inside these hours.</p></div>
      <div style="padding:6px 16px 12px">
        ${[1,2,3,4,5,6,0].map(dw=>{const r=days[dw]||[];return `<div class="hr-day"><label class="hr-ck" style="padding:6px 10px"><input type="checkbox" data-av-day="${dw}" ${r.length?"checked":""}><span>${DOW[dw]}</span></label>
          <div class="hr-rng">${r.length?r.map((x,i)=>`<input type="time" data-av-r="${dw}" data-i="${i}" data-f="s" value="${esc(x.s)}"> to <input type="time" data-av-r="${dw}" data-i="${i}" data-f="e" value="${esc(x.e)}"><button class="btn sm ghost" data-av-rm="${dw}" data-i="${i}" aria-label="Remove hours">✕</button>`).join('<span class="hint">and</span>')+`<button class="btn sm ghost" data-av-add="${dw}">+ hours</button>`:'<span class="hint">Not available</span>'}</div></div>`}).join("")}
        <div class="actions" style="margin-top:12px;align-items:center"><label class="f" style="width:170px"><span>Interview length</span><select data-av-slot>${[20,30,45,60].map(n=>`<option value="${n}" ${slotMin()===n?"selected":""}>${n} minutes</option>`).join("")}</select></label>
          <label class="hr-ck" style="align-self:end"><input type="checkbox" data-av-self ${a.selfBook?"checked":""}><span>Let candidates book themselves <span class="hint">(link coming later; saved for when it's turned on)</span></span></label></div>
      </div></div>
     <div class="panel"><div class="hd"><h2>Day changes</h2><p>Take a day off or change the hours for one date.</p></div>
      <div style="padding:10px 16px;display:grid;gap:8px">
        ${ov.map(([d,o])=>`<div class="hr-rng"><b style="min-width:120px">${esc(fmtAppt(d))}</b>${o.off?'<span class="tag late">Off</span>':(o.r||[]).map((x,i)=>`<input type="time" data-ov-r="${d}" data-i="${i}" data-f="s" value="${esc(x.s)}"> to <input type="time" data-ov-r="${d}" data-i="${i}" data-f="e" value="${esc(x.e)}">`).join(" ")}<button class="btn sm ghost" data-ov-rm="${d}">Remove</button></div>`).join("")||'<span class="hint">No changes.</span>'}
        <div class="hr-rng"><input type="date" id="ovDay" min="${t}"><button class="btn sm" data-ov-add="off">Day off</button><button class="btn sm" data-ov-add="hours">Different hours</button></div>
      </div></div>`;
  }
  let avT=null;
  function saveAvail(){clearTimeout(avT);avT=setTimeout(async()=>{const {error}=await db.from("hiring_config").update({data:cfg.avail,updated_at:new Date().toISOString(),updated_by:me}).eq("id","avail");if(error)toast(cleanErr(error))},500)}
  let mainT=null;
  function saveMain(now_){clearTimeout(mainT);const go=async()=>{const {error}=await db.from("hiring_config").update({data:cfg.main,updated_at:new Date().toISOString(),updated_by:me}).eq("id","main");if(error)toast(cleanErr(error))};if(now_)return go();mainT=setTimeout(go,600)}

  /* ---------- Metrics ---------- */
  function metricsHTML(){
    const L=cands.filter(c=>msub==="all"||c.role===msub);
    const wk=d=>{const x=new Date((d||"").slice(0,10)+"T12:00:00Z");const dw=(x.getUTCDay()+6)%7;x.setUTCDate(x.getUTCDate()-dw);return x.toISOString().slice(0,10)};
    const weeks=[...Array(8)].map((_,i)=>wk(addDays(today(),-7*(7-i))));
    const bySrc={};L.forEach(c=>{const w=wk(c.applied_on||c.created_at);if(!weeks.includes(w))return;((bySrc[c.source]=bySrc[c.source]||{})[w]=(bySrc[c.source][w]||0)+1)});
    const med=a=>{if(!a.length)return null;a=a.slice().sort((x,y)=>x-y);const m=Math.floor(a.length/2);return a.length%2?a[m]:(a[m-1]+a[m])/2};
    const fc=L.filter(c=>c.first_contact_at).map(c=>hrs(new Date(c.first_contact_at)-new Date(c.created_at)));
    const fcS=fc.length?(med(fc)<24?Math.round(med(fc)*10)/10+" hrs":Math.round(med(fc)/24*10)/10+" days"):"–";
    const reached=k=>L.filter(c=>c.stage_at&&c.stage_at[k]).length;
    const funnel=STAGES.map(([k,n])=>({k,n,v:reached(k)}));
    const intSet=L.filter(c=>["yes","late","noshow"].includes(get(c.data,"interview.attended"))),intNo=intSet.filter(c=>c.data.interview.attended==="noshow").length;
    const wiSet=L.filter(c=>get(c.data,"working.attended")),wiNo=wiSet.filter(c=>c.data.working.attended==="noshow").length;
    const firstPaid=c=>c.first_paid_day||(get(c.data,"working.attended")&&get(c.data,"working.attended")!=="noshow"?get(c.data,"working.at"):null);
    const dpd=L.map(c=>{const f=firstPaid(c);return f&&c.applied_on?(new Date(f)-new Date(c.applied_on))/864e5:null}).filter(x=>x!=null&&x>=0);
    const hired=L.filter(c=>c.stage_at&&c.stage_at.hired);
    const ret=(n,src)=>{const pool=hired.filter(c=>(!src||c.source===src)&&(Date.now()-new Date(c.stage_at.hired))/864e5>=n);if(!pool.length)return "–";
      const on=pool.filter(c=>{const left=get(c.data,"training.leftOn");return !left||(new Date(left)-new Date(c.stage_at.hired))/864e5>=n});return Math.round(on.length/pool.length*100)+"% ("+on.length+"/"+pool.length+")"};
    const srcs=SOURCES_H.filter(s=>L.some(c=>c.source===s));
    const k=(l,v,s)=>`<div class="kpi"><div class="lab">${l}</div><div class="val">${v}</div><div class="sub">${s}</div></div>`;
    return `<div class="pills">${[["all","All roles"],...ROLES_H].map(([k2,n])=>`<button class="pill" data-hr-msub="${k2}" aria-pressed="${msub===k2}">${n}</button>`).join("")}</div>
     <div class="hr-kpis">${k("Applicants (8 wks)",L.filter(c=>weeks.includes(wk(c.applied_on||c.created_at))).length,"by applied date")+k("Time to first contact",fcS,"median, from added to first touch")+k("Interview no-shows",intSet.length?Math.round(intNo/intSet.length*100)+"%":"–",`${intNo} of ${intSet.length}`)+k("Working interview no-shows",wiSet.length?Math.round(wiNo/wiSet.length*100)+"%":"–",`${wiNo} of ${wiSet.length}`)+k("Apply → first paid day",dpd.length?Math.round(med(dpd))+" days":"–","median")+k("Hired",hired.length,`${L.filter(c=>c.stage==="training").length} in training now`)}</div>
     <div class="panel"><div class="hd"><h2>Applicants per week by source</h2></div><div class="tbl-wrap"><table><thead><tr><th>Source</th>${weeks.map(w=>`<th class="num">${fmtDate(w)}</th>`).join("")}<th class="num">Total</th></tr></thead><tbody>
       ${Object.keys(bySrc).length?Object.entries(bySrc).map(([s,o])=>`<tr><td>${esc(s)}</td>${weeks.map(w=>`<td class="num">${o[w]||"–"}</td>`).join("")}<td class="num">${Object.values(o).reduce((a,b)=>a+b,0)}</td></tr>`).join(""):`<tr><td colspan="10" class="hint">No applicants in the last 8 weeks.</td></tr>`}</tbody></table></div></div>
     <div class="panel"><div class="hd"><h2>Funnel</h2><p>How many candidates reached each stage, and the share that made it from the stage before.</p></div><div class="tbl-wrap"><table><tbody>
       ${funnel.map((f,i)=>{const prev=i?funnel[i-1].v:f.v;return `<tr><td>${f.n}</td><td class="num">${f.v}</td><td style="width:40%"><div class="hr-bar"><i style="width:${funnel[0].v?Math.round(f.v/funnel[0].v*100):0}%"></i></div></td><td class="num hint">${i?(prev?Math.round(f.v/prev*100)+"%":"–"):""}</td></tr>`}).join("")}
       <tr><td>Not a fit</td><td class="num">${L.filter(c=>c.stage==="notfit").length}</td><td colspan="2" class="hint">${esc(Object.entries(L.filter(c=>c.stage==="notfit").reduce((o,c)=>(o[c.exit_reason||"No reason"]=(o[c.exit_reason||"No reason"]||0)+1,o),{})).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([r,n])=>`${r} ${n}`).join(" · "))}</td></tr>
       <tr><td>Ghosted</td><td class="num">${L.filter(c=>c.stage==="ghosted").length}</td><td colspan="2"></td></tr></tbody></table></div></div>
     <div class="panel"><div class="hd"><h2>Still on the crew (30 / 60 / 90 days after hire)</h2><p>Counts people hired at least that long ago. Mark someone as left in their Training section.</p></div><div class="tbl-wrap"><table><thead><tr><th>Source</th><th class="num">Hired</th><th class="num">30 days</th><th class="num">60 days</th><th class="num">90 days</th></tr></thead><tbody>
       ${[["All",null],...srcs.map(s=>[s,s])].map(([n,s])=>`<tr><td>${esc(n)}</td><td class="num">${hired.filter(c=>!s||c.source===s).length}</td><td class="num">${ret(30,s)}</td><td class="num">${ret(60,s)}</td><td class="num">${ret(90,s)}</td></tr>`).join("")}</tbody></table></div></div>
     ${admin()?`<div class="hint">Cost per hire (Indeed spend ÷ hires still on at 90 days) is on Pulse. Log Indeed spend in Settings.</div>`:""}`;
  }

  /* ---------- Settings (owners/admins) ---------- */
  function edList(path,items,fields,opts){
    opts=opts||{};
    return `<div class="hr-ed">${items.map((it,i)=>`<div class="hr-edrow"><div class="mv"><button data-ed-mv="${path}" data-i="${i}" data-d="-1" aria-label="Move up" ${i?"":"disabled"}>↑</button><button data-ed-mv="${path}" data-i="${i}" data-d="1" aria-label="Move down" ${i<items.length-1?"":"disabled"}>↓</button></div>
      <div class="fs">${fields.map(([f,ph,ta])=>ta?`<textarea data-ed="${path}" data-i="${i}" data-f="${f}" placeholder="${esc(ph)}">${esc(typeof it==="string"?it:it[f]||"")}</textarea>`:`<input data-ed="${path}" data-i="${i}" data-f="${f}" placeholder="${esc(ph)}" value="${esc(typeof it==="string"?it:it[f]||"")}">`).join("")}
        ${opts.child?`<div class="plabel" style="margin-top:4px">Questions</div>${edList(path+"."+i+".qs",it.qs||[],[["q","Question"]])}`:""}</div>
      <button class="del" data-ed-del="${path}" data-i="${i}" aria-label="Delete">✕</button></div>`).join("")}
      <div><button class="btn sm" data-ed-add="${path}" data-kind="${opts.child?"group":fields.length===1&&fields[0][0]==="_"?"str":fields[0][0]}">+ Add</button></div></div>`;
  }
  function settingsHTML(){
    if(!admin())return "";
    const q=Q(editRole),m=cfg.main,pb=m.playbook||{};
    const hires=cands.filter(c=>c.stage_at&&c.stage_at.hired).length;
    const p=`questions.${editRole}`;
    return `<div class="panel"><div class="hd"><h2>Offer approval</h2><p>When it's on, Nick has to get your OK before he can move anyone to Offer sent. "Automatic" keeps it on until Nick has 5 hires (${hires} so far), then turns off.</p></div>
       <div class="rates"><div class="pills">${[["auto","Automatic"],["on","Always on"],["off","Off"]].map(([k,n])=>`<button class="pill" data-hr-appr="${k}" aria-pressed="${(m.approval||"auto")===k}">${n}</button>`).join("")}</div><span class="hint">Right now: ${approvalNeeded()?"approval required":"no approval needed"}</span></div></div>
     <div class="panel"><div class="hd"><h2>Hiring playbook</h2><p>Pinned at the top of the Hiring tab.</p></div>
       <div class="biz" style="grid-template-columns:1fr"><label class="f"><span>Link (Google Doc, PDF…)</span><input data-pb="url" value="${esc(pb.url||"")}" placeholder="https://"></label>
       <label class="f"><span>Or paste it here</span><textarea data-pb="text" style="min-height:160px" placeholder="Interview script, scorecard, training plan">${esc(pb.text||"")}</textarea></label></div></div>
     <div class="panel"><div class="hd"><h2>Indeed spend</h2><p>Only you see this. Pulse divides it by hires still on the crew at 90 days.</p></div>
       <div class="dl">${spend.map(s=>`<div class="dlrow"><span class="dln">${esc(new Date(s.month+"T12:00").toLocaleDateString("en-US",{month:"long",year:"numeric"}))}</span><span class="hint">${esc(s.source)}</span><span class="dlp">${money(s.amount)} <button class="btn sm ghost" data-sp-del="${esc(s.id)}" aria-label="Delete">✕</button></span></div>`).join("")||'<div class="dlrow hint">Nothing logged yet.</div>'}</div>
       <div class="rates"><label>Month<input class="select" type="month" id="spM" value="${today().slice(0,7)}"></label><label>Amount<input class="select" type="number" min="0" step="1" id="spA" placeholder="$"></label><button class="btn sm primary" data-hr="spend">Add</button></div></div>
     <div class="panel"><div class="hd"><h2>Questions and checklists</h2><p>Changes save as you type and show up on every candidate. Grey notes are the "good answer" hints under each question.</p>
       <div class="pills" style="flex-basis:100%">${ROLES_H.map(([k,n])=>`<button class="pill" data-hr-edrole="${k}" aria-pressed="${editRole===k}">${n}</button>`).join("")}${(m.questions||{})[editRole]?`<button class="btn sm ghost" data-hr="reset-q" style="margin-left:auto">Reset ${editRole} to defaults</button>`:""}</div></div>
       <div style="padding:14px 16px;display:grid;gap:18px">
        <fieldset><legend>Phone screen</legend>${edList(p+".phone",q.phone,[["q","Question"],["good","Good answer note",1]])}
          <label class="f"><span>Pass rule</span><input data-edv="${p}.phonePass" value="${esc(q.phonePass||"")}"></label></fieldset>
        <fieldset><legend>Sit-down interview groups (each scored 1–5)</legend>${edList(p+".interview",q.interview,[["name","Group name"],["cat","Score category"],["good","Good / bad answer note",1]],{child:1})}
          <label class="f"><span>Closing question</span><input data-edv="${p}.close" value="${esc(q.close||"")}"></label></fieldset>
        <fieldset><legend>Working interview checklist</legend>${edList(p+".working",q.working,[["t","Item"]])}</fieldset>
        <fieldset><legend>Not-a-fit reasons</legend>${edList(p+".notFit",q.notFit,[["_","Reason"]])}</fieldset>
        <fieldset><legend>Day-one checklist (on Hired)</legend>${edList(p+".onboard",q.onboard,[["t","Item"]])}</fieldset>
        <fieldset><legend>Skills sign-off (before Journeyman)</legend>${edList(p+".skills",q.skills,[["t","Skill"]])}</fieldset>
       </div></div>`;
  }
  function editQ(){const m=cfg.main;m.questions=m.questions||{};if(!m.questions[editRole])m.questions[editRole]=JSON.parse(JSON.stringify(Q(editRole)));return m}
  const rid=()=>Math.random().toString(36).slice(2,8);

  /* ---------- candidate record ---------- */
  function ans(c,path,q,good){
    const v=get(c.data,path)||"";
    return `<div class="hr-q"><div class="hr-qt">${esc(q)}</div><div class="hr-ab"><textarea data-hp="${path}" rows="2" placeholder="Type or tap the mic">${esc(v)}</textarea><button type="button" class="hr-mic ${micPath===path?"on":""}" data-mic="${path}" aria-label="Dictate">${MIC}</button></div>${good?`<div class="hr-good">${esc(good)}</div>`:""}</div>`;
  }
  const pick=(path,cur,opts)=>`<div class="pills">${opts.map(([k,n])=>`<button class="pill" data-hset="${path}" data-v="${k}" aria-pressed="${cur===k}">${n}</button>`).join("")}</div>`;
  function sheet(){
    const root=$("#hrRoot")||document.body.appendChild(Object.assign(document.createElement("div"),{id:"hrRoot"}));
    const c=openId&&C(openId);if(!c){root.innerHTML="";return}
    const keep=root.querySelector(".sheet")?.scrollTop||0;
    const q=Q(c.role),d=c.data||(c.data={}),s=scores(c),hiredish=["hired","training"].includes(c.stage);
    const sec=[["s-info","Info"],["s-phone","Phone screen"],["s-int","Interview"],["s-wi","Working interview"],["s-dec","Decision"],...(hiredish?[["s-on","Day one"],["s-tr","Training"]]:[]),["s-log","Activity"]];
    const att=get(d,"phone.attempts")||0,ph=get(d,"phone")||{};
    const i=get(d,"interview")||{},w=get(d,"working")||{},dec=get(d,"decision")||{};
    const intDay=i.at?etDay(i.at):(i.pickDay||"");
    const ap=approvalNeeded(),appr=dec.approval;
    root.innerHTML=`<div class="scrim" data-hr="close-scrim"><div class="sheet hr-sheet" role="dialog" aria-label="Candidate">
      <div class="sh"><h2>${esc(c.name)}</h2><span class="tag" style="color:${SC[c.stage]}">${SN[c.stage]}</span>${late(c)?'<span class="tag late">48h+</span>':""}<button class="x" data-hr="close" aria-label="Close">×</button>
      <div class="hr-jump">${sec.map(([id,n])=>`<button class="chip" data-hr-jump="${id}">${n}</button>`).join("")}</div></div>
      <div class="hr-body"><div class="hr-main">
        <div style="display:grid;gap:8px">
          <div class="plabel">Stage</div>
          <select class="select" data-hr-stage style="max-width:320px">${ALLST.map(([k,n])=>`<option value="${k}" ${c.stage===k?"selected":""}>${n}</option>`).join("")}</select>
          ${c.stage==="notfit"?`<div class="hint">Reason: ${esc(c.exit_reason||"")}</div>`:""}
          <div class="actions">${c.phone?`<a class="btn sm" href="tel:${esc(tel(c.phone))}" data-hr-touch="call">Call</a><button class="btn sm" data-hr="text">Text</button>`:""}${c.email?`<a class="btn sm ghost" href="mailto:${esc(c.email)}" data-hr-touch="email">Email</a>`:""}
            ${!["notfit","ghosted"].includes(c.stage)?`<button class="btn sm ghost" data-hr="notfit" style="color:var(--bad)">Not a fit</button><button class="btn sm ghost" data-hr-set-stage="ghosted">Ghosted</button>`:""}</div>
        </div>

        <fieldset id="s-info"><legend>Candidate</legend>
          <div class="grid2"><label class="f"><span>Name</span><input data-hf="name" value="${esc(c.name)}"></label><label class="f"><span>Role</span><select data-hf="role">${ROLES_H.map(([k,n])=>`<option value="${k}" ${c.role===k?"selected":""}>${n}</option>`).join("")}</select></label></div>
          <div class="grid2"><label class="f"><span>Phone</span><input type="tel" data-hf="phone" value="${esc(c.phone||"")}"></label><label class="f"><span>Email</span><input type="email" data-hf="email" value="${esc(c.email||"")}"></label></div>
          <div class="grid2"><label class="f"><span>Town</span><input data-hf="town" value="${esc(c.town||"")}"></label><label class="f"><span>Distance from Turnersville</span><input readonly value="${c.distance_mi?`≈ ${Math.round(c.distance_mi)} miles driving`:c.town?"Working it out…":"Add a town"}" style="color:${c.distance_mi>60?"var(--bad)":"inherit"}"></label></div>
          <div class="grid2"><label class="f"><span>Source</span><select data-hf="source">${SOURCES_H.map(x=>`<option ${c.source===x?"selected":""}>${x}</option>`).join("")}</select></label><label class="f"><span>Applied</span><input type="date" data-hf="applied_on" value="${esc(c.applied_on||"")}"></label></div>
          <div class="hr-res"><span class="plabel">Resume</span>${c.resume_path?`<a href="#" data-hr="resume">Open resume</a><button class="btn sm ghost" data-hr="resume-rm">Remove</button>`:`<label class="btn sm">Upload resume<input type="file" accept=".pdf,.doc,.docx,image/*" data-hr-resume hidden></label>`}</div>
          <label class="f"><span>Indeed screener answers</span><textarea data-hf="screener" placeholder="Paste the screener answers from Indeed">${esc(c.screener||"")}</textarea></label>
        </fieldset>

        <fieldset id="s-phone"><legend>Phone screen · 10 min</legend>
          <div class="actions" style="align-items:center"><span class="hint">Log the call:</span>${[["reached","Reached"],["voicemail","Voicemail"],["noanswer","No answer"]].map(([k,n])=>`<button class="btn sm ${ph.outcome===k?"primary":""}" data-hr-call="${k}">${n}</button>`).join("")}<span class="hint">${att} attempt${att===1?"":"s"}${ph.lastAt?" · last "+fmtWhen(ph.lastAt):""}</span></div>
          ${att>=3&&ph.outcome!=="reached"?`<div class="hint" style="color:var(--warn)">${att} tries with no answer. Move to Ghosted if they don't call back.</div>`:""}
          ${q.phone.map(x=>`<div class="hr-q">${ans(c,`phone.q.${x.k}.a`,x.q,x.good).replace('<div class="hr-q">','').replace(/<\/div>$/,'')}<div class="hr-pf"><button data-hpf="phone.q.${x.k}.ok" data-v="pass" aria-pressed="${get(d,`phone.q.${x.k}.ok`)==="pass"}">Pass</button><button data-hpf="phone.q.${x.k}.ok" data-v="fail" aria-pressed="${get(d,`phone.q.${x.k}.ok`)==="fail"}">Fail</button></div></div>`).join("")}
          ${q.phonePass?`<div class="hint">${esc(q.phonePass)}</div>`:""}
          <div class="plabel">Phone screen result</div>${pick("phone.result",ph.result,[["pass","Pass"],["fail","Fail"]])}
        </fieldset>

        <fieldset id="s-int"><legend>Sit-down interview · 30 min</legend>
          ${i.at?`<div class="ag-status"><span class="tag ref">Booked</span><b>${esc(fmtAppt(i.at))}</b><button class="btn sm ghost" data-hr="unbook">Change</button></div>`
            :`<label class="f" style="max-width:220px"><span>Pick a day</span><input type="date" data-hr-pickday min="${today()}" value="${esc(intDay)}"></label>
              ${intDay?(()=>{const sl=slotsFor(intDay,c.id);return sl.length?`<div class="hr-slots">${sl.map(x=>`<button data-hr-book="${x.iso}" ${x.taken||x.past?"disabled":""}>${fmtT(x.hm)}</button>`).join("")}</div>`:`<div class="hint">No interview hours that day. Set your hours in Interview calendar, or book a custom time:</div>`})():""}
              ${intDay?`<div class="hr-rng"><input type="time" id="hrCustT"><button class="btn sm" data-hr="book-custom">Book custom time</button></div>`:""}`}
          <div class="plabel">Showed up?</div>${pick("interview.attended",i.attended,[["yes","Yes"],["late","Late"],["noshow","No-show"]])}
          ${q.interview.map(g=>{const sc=+get(d,`interview.groups.${g.k}.score`)||0;return `<div class="hr-grp"><div class="gh"><b>${esc(g.name)}</b><span class="tag">${esc(g.cat)}</span>
            <div class="hr-score" role="group" aria-label="Score ${esc(g.cat)}">${[1,2,3,4,5].map(n=>`<button data-hscore="interview.groups.${g.k}.score" data-v="${n}" class="${n<3?"low":""}" aria-pressed="${sc===n}">${n}</button>`).join("")}</div></div>
            ${(g.qs||[]).map(x=>ans(c,`interview.groups.${g.k}.a.${x.k}`,x.q,"")).join("")}
            ${g.good?`<div class="hr-good">${esc(g.good)}</div>`:""}</div>`}).join("")}
          ${q.close?ans(c,"interview.close",q.close,""):""}
        </fieldset>

        <fieldset id="s-wi"><legend>Working interview · paid half day</legend>
          ${w.at?`<div class="ag-status"><span class="tag ref">Booked</span><b>${esc(fmtAppt(w.at))}</b>${w.job?`<span>${esc(w.job)}</span>`:""}<button class="btn sm ghost" data-hr="wi-clear">Change</button></div>`
            :installs===null?`<button class="btn sm" data-hr="load-jobs">Pick a job from the install calendar</button>`
            :`<label class="f"><span>Job from the install calendar</span><select data-hr-wijob><option value="">Pick a job…</option>${installs.map(x=>`<option value="${esc(x.id)}">${esc(fmtAppt(x.day))} · ${esc(x.customer||"Install")}${x.town?" · "+esc(x.town):""}${x.crew?" · "+esc(x.crew):""}</option>`).join("")}</select></label>${installs.length?"":'<div class="hint">No upcoming installs on the calendar.</div>'}`}
          <div class="plabel">Showed up?</div>${pick("working.attended",w.attended,[["yes","Yes"],["late","Late"],["noshow","No-show"]])}
          <div class="hr-cks">${q.working.map(x=>`<label class="hr-ck"><input type="checkbox" data-hck="working.checks.${x.k}" ${get(d,`working.checks.${x.k}`)?"checked":""}><span>${esc(x.t)}</span></label>`).join("")}</div>
          ${ans(c,"working.thoughts","What did you think?","Ask the crew lead too.")}
          <div class="gh" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><b>Score</b><div class="hr-score">${[1,2,3,4,5].map(n=>`<button data-hscore="working.score" data-v="${n}" class="${n<3?"low":""}" aria-pressed="${+w.score===n}">${n}</button>`).join("")}</div></div>
          <div class="plabel">Want them back?</div>${pick("working.back",w.back,[["yes","Yes"],["no","No"]])}
        </fieldset>

        <fieldset id="s-dec"><legend>Decision</legend>
          <div class="hr-tot"><b>${s.total}<span style="font-size:18px;color:var(--mute)">/${s.max}</span></b><span class="hint">${s.done} of ${s.parts.length} scored · hire rule: ${s.need}+ with nothing under 3</span></div>
          <div class="pills">${s.parts.map(p=>`<span class="tag ${p.v&&p.v<3?"late":p.v?"ok":""}">${esc(p.n)} ${p.v||"–"}</span>`).join("")}</div>
          ${s.low.length?`<div class="hr-flag">⚑ Under 3: ${esc(s.low.map(p=>p.n).join(", "))}</div>`:""}
          ${s.complete?`<div class="hint" style="color:${s.meets?"var(--ok)":"var(--bad)"}">${s.meets?"Meets the hire rule.":"Doesn't meet the hire rule."}</div>`:""}
          <div class="plabel">Decision</div>${pick("decision.decision",dec.decision,[["hire","Hire"],["pass","Pass"]])}
          ${dec.decision==="pass"&&c.stage!=="notfit"?`<div class="actions"><button class="btn sm" data-hr="notfit">Move to Not a fit</button></div>`:""}
          ${ans(c,"decision.note","Notes on the decision","")}
          ${dec.decision==="hire"?`<div class="dep">
            ${!ap&&appr!=="approved"?`<div class="hint">No approval needed right now.</div>`:appr==="approved"?`<div class="ag-status"><span class="tag ok">Approved by Eric</span></div>`:appr==="declined"?`<div class="ag-status"><span class="tag late">Eric said no</span></div>`:appr==="pending"?`<div class="ag-status"><span class="tag ref">Waiting on Eric</span><span>asked ${esc(fmtWhen(dec.requested))}</span></div>`:`<div class="hint">Eric approves offers until Nick has 5 hires.</div>`}
            <div class="actions">
              ${ap&&!admin()&&!appr?`<button class="btn sm primary" data-hr="ask-approval">Ask Eric to approve</button>`:""}
              ${admin()&&appr!=="approved"?`<button class="btn sm primary" data-hr="approve">Approve offer</button>`:""}${admin()&&appr==="pending"?`<button class="btn sm ghost" data-hr="decline">Decline</button>`:""}
              ${["offer","hired","training"].includes(c.stage)?"":`<button class="btn sm ${(!ap||appr==="approved"||admin())?"primary":""}" data-hr-set-stage="offer" ${ap&&appr!=="approved"&&!admin()?"disabled":""}>Mark offer sent</button>`}
              ${c.stage==="offer"?`<button class="btn sm primary" data-hr-set-stage="hired">They accepted → Hired</button>`:""}
            </div></div>`:""}
        </fieldset>

        ${hiredish?`<fieldset id="s-on"><legend>Day one</legend>
          <div class="hr-cks">${q.onboard.map(x=>`<label class="hr-ck"><input type="checkbox" data-hck="onboard.${x.k}" ${get(d,`onboard.${x.k}`)?"checked":""}><span>${esc(x.t)}</span></label>`).join("")}</div>
          ${c.role==="installer"?(c.login_email?`<div class="ag-status"><span class="tag ok">Login</span><span>${esc(c.login_email)} · Installer in training</span></div>`
            :`<div class="dep"><b>Create their Installer in Training login</b><div class="grid2"><label class="f"><span>Email</span><input id="hrLE" type="email" value="${esc(c.email||"")}"></label><label class="f"><span>Password (give it to them)</span><input id="hrLP" value="${esc(pw())}"></label></div><div class="actions"><button class="btn sm primary" data-hr="login">Create login</button></div></div>`):""}
          ${c.stage==="hired"?`<div class="actions"><button class="btn sm primary" data-hr-set-stage="training">Start training</button></div>`:""}
        </fieldset>
        <fieldset id="s-tr"><legend>Training</legend>
          <div class="plabel">First 10 days</div>
          <div class="hr-cks">${[...Array(10)].map((_,n)=>`<label class="hr-ck"><input type="checkbox" data-hck="training.days.${n+1}" ${get(d,`training.days.${n+1}`)?"checked":""}><span>Day ${n+1}</span></label>`).join("")}</div>
          ${ans(c,"training.dayNotes","Notes from the first 10 days","")}
          <div class="plabel">Skills sign-off (${q.skills.filter(x=>get(d,`training.skills.${x.k}`)).length}/${q.skills.length})</div>
          <div class="hr-cks">${q.skills.map(x=>`<label class="hr-ck"><input type="checkbox" data-hck="training.skills.${x.k}" ${get(d,`training.skills.${x.k}`)?"checked":""}><span>${esc(x.t)}</span></label>`).join("")}</div>
          ${get(d,"training.promotedAt")?`<div class="ag-status"><span class="tag ok">Journeyman</span><span>since ${esc(fmtDate(d.training.promotedAt))}</span></div>`
            :`<div class="actions"><button class="btn sm ${q.skills.every(x=>get(d,`training.skills.${x.k}`))?"primary":""}" data-hr="promote" ${q.skills.every(x=>get(d,`training.skills.${x.k}`))?"":"disabled"}>Promote to Journeyman</button><span class="hint">${c.login_email?"":"Create their login first. "}Unlocks when every skill is signed off. Only Eric can make someone a Lead Installer.</span></div>`}
          ${[30,60,90].map(n=>`<div class="hr-grp"><div class="gh"><b>${n}-day check-in</b>${c.stage_at&&c.stage_at.hired?`<span class="hint">due ${esc(fmtDate(addDays(etDay(c.stage_at.hired),n)))}</span>`:""}</div>
            ${pick(`training.c${n}.outcome`,get(d,`training.c${n}.outcome`),[["on","On track"],["work","Needs work"],["cut","Cut"]])}${ans(c,`training.c${n}.note`,"Notes","")}</div>`).join("")}
          <div class="grid2"><label class="f"><span>Left the company on (if they did)</span><input type="date" data-hpv="training.leftOn" value="${esc(get(d,"training.leftOn")||"")}"></label><label class="f"><span>First paid day</span><input type="date" data-hf="first_paid_day" value="${esc(c.first_paid_day||"")}"></label></div>
        </fieldset>`:""}
      </div>
      <aside class="hr-side" id="s-log"><div class="plabel">Activity</div>
        <div class="notebar"><input id="hrNote" placeholder="Add a note"><button class="btn sm" data-hr="note">Add</button></div>
        <div class="hr-log" id="hrLog"></div>
        ${admin()?`<div class="actions" style="margin-top:14px"><button class="btn sm ghost" data-hr="delete" style="color:var(--bad)">Delete candidate</button></div>`:""}
      </aside></div></div></div>`;
    renderLog();
    const sh=root.querySelector(".sheet");if(sh&&keep)sh.scrollTop=keep;
  }
  function renderLog(){
    const el=$("#hrLog");if(!el)return;const L=acts[openId];
    if(!L){el.innerHTML='<span class="hint">Loading…</span>';return}
    el.innerHTML=L.map(a=>{const m=a.meta||{};let t=a.body||"";
      if(a.kind==="stage"&&m.to&&!a.body)t=`${m.from?SN[m.from]+" → ":""}${SN[m.to]}${m.to==="notfit"&&m.reason?` (${m.reason})`:""}`;
      if(a.kind==="call")t=`Call: ${({reached:"reached",voicemail:"left voicemail",noanswer:"no answer"})[m.outcome]||""}${a.body?" · "+a.body:""}`;
      if(a.kind==="sms")t=`Text: ${a.body||""}`;
      return `<div class="${esc(a.kind)}"><time>${esc(fmtWhen(a.at))} · ${esc(nm(a.by))}</time>${esc(t)}</div>`}).join("")||'<span class="hint">Nothing yet.</span>';
  }
  const pw=()=>{const w=["Glow","Track","Lumen","Yuzu","Peak","Ridge","Bright","Volt"];return w[Math.floor(Math.random()*w.length)]+(1000+Math.floor(Math.random()*9000))+"!"};

  /* ---------- new candidate ---------- */
  function newForm(){
    const root=$("#hrRoot")||document.body.appendChild(Object.assign(document.createElement("div"),{id:"hrRoot"}));
    openId=null;
    root.innerHTML=`<div class="scrim" data-hr="close-scrim"><div class="sheet" role="dialog" aria-label="New candidate">
      <div class="sh"><h2>New candidate</h2><button class="x" data-hr="close" aria-label="Close">×</button></div>
      <form class="sb" id="hrNew">
        <label class="f"><span>Name *</span><input name="name" required autocomplete="off"></label>
        <div class="grid2"><label class="f"><span>Phone</span><input name="phone" type="tel" inputmode="tel"></label><label class="f"><span>Email</span><input name="email" type="email"></label></div>
        <div class="grid2"><label class="f"><span>Town</span><input name="town" placeholder="e.g. Glassboro"></label><label class="f"><span>Role</span><select name="role">${ROLES_H.map(([k,n])=>`<option value="${k}" ${k===roleF?"selected":""}>${n}</option>`).join("")}</select></label></div>
        <div class="grid2"><label class="f"><span>Source *</span><select name="source" required><option value="">Pick one</option>${SOURCES_H.map(s=>`<option>${s}</option>`).join("")}</select></label><label class="f"><span>Applied</span><input name="applied_on" type="date" value="${today()}"></label></div>
        <label class="f"><span>Resume</span><input name="resume" type="file" accept=".pdf,.doc,.docx,image/*"></label>
        <label class="f"><span>Indeed screener answers</span><textarea name="screener" placeholder="Paste them here"></textarea></label>
        <div class="actions"><button class="btn primary" type="submit">Add candidate</button></div>
      </form></div></div>`;
    setTimeout(()=>root.querySelector("input[name=name]")?.focus(),50);
  }
  async function submitNew(f){
    const fd=new FormData(f),row={};["name","phone","email","town","role","source","applied_on","screener"].forEach(k=>{const v=String(fd.get(k)||"").trim();if(v)row[k]=v});
    if(!row.name)return toast("Add their name");if(!row.source)return toast("Pick where they came from");
    const b=f.querySelector("button[type=submit]");b.disabled=true;b.textContent="Adding…";
    const {data,error}=await db.from("hiring_candidates").insert(row).select().single();
    if(error){b.disabled=false;b.textContent="Add candidate";return toast(cleanErr(error))}
    cands.unshift(data);
    const file=fd.get("resume");if(file&&file.size)await uploadResume(data,file);
    if(data.town)distance(data);
    openId=data.id;acts[data.id]=null;loadActs(data.id);sheet();render();toast("Candidate added");
  }
  async function uploadResume(c,file){
    const ext=(file.name.split(".").pop()||"pdf").toLowerCase().replace(/[^a-z0-9]/g,"");
    const path=`${c.id}/resume-${Date.now()}.${ext}`;
    const {error}=await db.storage.from("hiring").upload(path,file,{contentType:file.type||undefined,upsert:false});
    if(error)return toast("Resume didn't upload: "+cleanErr(error));
    c.resume_path=path;await patch(c,{resume_path:path},true);logAct(c,"note","Uploaded a resume");if(openId===c.id)sheet();
  }
  async function distance(c){
    try{const r=await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=us&q="+encodeURIComponent(c.town+(/,/.test(c.town)?"":", New Jersey")));const j=await r.json();
      if(!j[0])return;const la=+j[0].lat,lo=+j[0].lon,R=3958.8,rad=x=>x*Math.PI/180;
      const a=Math.sin(rad(la-TURNERSVILLE.lat)/2)**2+Math.cos(rad(TURNERSVILLE.lat))*Math.cos(rad(la))*Math.sin(rad(lo-TURNERSVILLE.lng)/2)**2;
      const mi=Math.round(2*R*Math.asin(Math.sqrt(a))*1.25*10)/10; // straight line × 1.25 ≈ driving miles
      c.distance_mi=mi;await patch(c,{distance_mi:mi},true);if(openId===c.id)sheet();if(view==="hiring")render();
    }catch(e){}
  }
  function askNotFit(c){
    const rs=Q(c.role).notFit;
    const root=$("#hrModal")||document.body.appendChild(Object.assign(document.createElement("div"),{id:"hrModal"}));
    root.innerHTML=`<div class="scrim" style="justify-content:center;align-items:center;z-index:26" data-hrm="close"><div class="panel" style="width:min(420px,92vw);max-height:80vh;overflow:auto" role="dialog" aria-label="Not a fit"><div class="hd"><h2>Why not a fit?</h2></div>
      <div class="dl">${rs.map(r=>`<button class="dlrow" data-hrm-reason="${esc(r)}">${esc(r)}</button>`).join("")}</div>
      <div class="rates"><button class="btn sm ghost" data-hrm="close">Cancel</button></div></div></div>`;
    root.dataset.cid=c.id;
  }

  /* ---------- dictation ---------- */
  function toggleMic(path){
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){toast("Use the mic on your keyboard to dictate on this device");document.querySelector(`[data-hp="${path}"]`)?.focus();return}
    if(mic){try{mic.stop()}catch(e){}const was=micPath;mic=null;micPath=null;markMic();if(was===path)return}
    const ta=document.querySelector(`[data-hp="${CSS.escape(path)}"]`);if(!ta)return;
    const r=new SR();r.lang="en-US";r.continuous=true;r.interimResults=false;
    r.onresult=e=>{let t="";for(let k=e.resultIndex;k<e.results.length;k++)if(e.results[k].isFinal)t+=e.results[k][0].transcript;
      if(!t)return;const el=document.querySelector(`[data-hp="${CSS.escape(path)}"]`);if(!el)return;el.value=(el.value?el.value.replace(/\s*$/," "):"")+t.trim();el.dispatchEvent(new Event("input",{bubbles:true}))};
    r.onend=()=>{if(mic===r){mic=null;micPath=null;markMic()}};
    r.onerror=e=>{if(e.error==="not-allowed")toast("Allow the microphone to dictate")};
    try{r.start();mic=r;micPath=path;markMic()}catch(e){toast("Couldn't start the mic")}
  }
  function markMic(){document.querySelectorAll("[data-mic]").forEach(b=>b.classList.toggle("on",b.dataset.mic===micPath))}

  /* ---------- events ---------- */
  const softSheet=()=>{clearTimeout(softSheet.t);softSheet.t=setTimeout(()=>{if(openId)sheet()},10)};
  document.addEventListener("click",async e=>{
    const t=e.target;
    const s=t.closest("[data-hr-sub]");if(s){sub=s.dataset.hrSub;render();return}
    const ro=t.closest("[data-hr-role]");if(ro){roleF=ro.dataset.hrRole;render();return}
    const ms=t.closest("[data-hr-msub]");if(ms){msub=ms.dataset.hrMsub;render();return}
    const cp=t.closest("[data-hr-col-pick]");if(cp){activeCol=cp.dataset.hrColPick;render();return}
    const er=t.closest("[data-hr-edrole]");if(er){editRole=er.dataset.hrEdrole;render();return}
    const apb=t.closest("[data-hr-appr]");if(apb){cfg.main.approval=apb.dataset.hrAppr;await saveMain(true);render();return}
    const op=t.closest("[data-hr-open]");if(op){openId=op.dataset.hrOpen;if(!acts[openId])loadActs(openId);sheet();return}
    const jp=t.closest("[data-hr-jump]");if(jp){document.getElementById(jp.dataset.hrJump)?.scrollIntoView({behavior:"smooth",block:"start"});return}
    // settings list editor
    const ea=t.closest("[data-ed-add]");if(ea){const m=editQ(),p=ea.dataset.edAdd.replace(/^questions\.[a-z]+\./,""),arr=get(m.questions[editRole],p)||[];const k=ea.dataset.kind;
      arr.push(k==="str"?"":k==="group"?{k:rid(),name:"",cat:"",good:"",qs:[]}:k==="q"?{k:rid(),q:"",good:""}:{k:rid(),t:""});set(m.questions[editRole],p,arr);saveMain();render();return}
    const ed=t.closest("[data-ed-del]");if(ed){if(!confirm("Delete this?"))return;const m=editQ(),p=ed.dataset.edDel.replace(/^questions\.[a-z]+\./,"");get(m.questions[editRole],p).splice(+ed.dataset.i,1);saveMain();render();return}
    const em=t.closest("[data-ed-mv]");if(em){const m=editQ(),p=em.dataset.edMv.replace(/^questions\.[a-z]+\./,""),a=get(m.questions[editRole],p),i=+em.dataset.i,j=i+ +em.dataset.d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];saveMain();render();return}
    // availability
    const aa=t.closest("[data-av-add]");if(aa){const A=cfg.avail;A.days=A.days||{};const r=A.days[aa.dataset.avAdd]=A.days[aa.dataset.avAdd]||[];const last=r[r.length-1];r.push(last?{s:last.e,e:fromMin(Math.min(toMin(last.e)+180,1439))}:{s:"09:00",e:"12:00"});saveAvail();render();return}
    const ar=t.closest("[data-av-rm]");if(ar){cfg.avail.days[ar.dataset.avRm].splice(+ar.dataset.i,1);saveAvail();render();return}
    const oa=t.closest("[data-ov-add]");if(oa){const d=$("#ovDay").value;if(!d)return toast("Pick a date");const A=cfg.avail;A.overrides=A.overrides||{};A.overrides[d]=oa.dataset.ovAdd==="off"?{off:true}:{r:[{s:"09:00",e:"12:00"}]};saveAvail();render();return}
    const orm=t.closest("[data-ov-rm]");if(orm){delete cfg.avail.overrides[orm.dataset.ovRm];saveAvail();render();return}
    const spd=t.closest("[data-sp-del]");if(spd){if(!confirm("Delete this spend entry?"))return;await db.from("hiring_spend").delete().eq("id",spd.dataset.spDel);spend=spend.filter(x=>x.id!==spd.dataset.spDel);render();return}
    // modal
    const mr=t.closest("[data-hrm-reason]");if(mr){const root=$("#hrModal"),c=C(root.dataset.cid);root.innerHTML="";if(c)setStage(c,"notfit",mr.dataset.hrmReason);return}
    const mc=t.closest("[data-hrm]");if(mc&&(t===mc||mc.tagName==="BUTTON")){$("#hrModal").innerHTML="";return}

    const b=t.closest("[data-hr],[data-hr-set-stage],[data-hr-call],[data-hset],[data-hpf],[data-hscore],[data-hr-book],[data-mic],[data-hr-touch]");if(!b)return;
    const c=openId&&C(openId);
    if(b.dataset.hrTouch&&c){logAct(c,b.dataset.hrTouch==="call"?"call":"email",b.dataset.hrTouch==="call"?"Called from the CRM":"Opened an email",{outcome:b.dataset.hrTouch==="call"?"dialed":""});return}
    if(b.dataset.mic){e.preventDefault();toggleMic(b.dataset.mic);return}
    if(b.dataset.hrSetStage&&c){setStage(c,b.dataset.hrSetStage);return}
    if(b.dataset.hrCall&&c){const o=b.dataset.hrCall,p=c.data.phone=c.data.phone||{};p.attempts=(p.attempts||0)+1;p.outcome=o;p.lastAt=new Date().toISOString();
      await patch(c,null,true);logAct(c,"call",null,{outcome:o,attempt:p.attempts});if(o==="reached"||c.stage==="new")bump(c,"contacted");sheet();render();return}
    if(b.dataset.hset&&c){const p=b.dataset.hset,v=get(c.data,p)===b.dataset.v?"":b.dataset.v;set(c.data,p,v);await patch(c,null,true);
      if(p==="phone.result"&&v==="pass")bump(c,"screened");
      if(p==="phone.result"&&v==="fail"&&!["notfit","ghosted"].includes(c.stage))askNotFit(c);
      if(p==="interview.attended"&&(v==="yes"||v==="late"))bump(c,"interviewed");
      if(p==="interview.attended"&&v==="noshow")logAct(c,"note","No-show for the interview");
      if(p==="working.attended"&&v==="noshow")logAct(c,"note","No-show for the working interview");
      if(p==="working.attended"&&(v==="yes"||v==="late")&&!c.first_paid_day&&get(c.data,"working.at")){c.first_paid_day=c.data.working.at;patch(c,{first_paid_day:c.first_paid_day},true)}
      if(p==="decision.decision"&&v)logAct(c,"note",`Decision: ${v==="hire"?"hire":"pass"}`);
      if(p.startsWith("training.c")&&v)logAct(c,"note",`${p.match(/c(\d+)/)[1]}-day check-in: ${({on:"on track",work:"needs work",cut:"cut"})[v]}`);
      sheet();render();return}
    if(b.dataset.hpf&&c){const p=b.dataset.hpf,v=get(c.data,p)===b.dataset.v?"":b.dataset.v;set(c.data,p,v);patch(c);b.parentNode.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x.dataset.v===v));return}
    if(b.dataset.hscore&&c){const p=b.dataset.hscore,v=+get(c.data,p)===+b.dataset.v?0:+b.dataset.v;set(c.data,p,v);await patch(c,null,true);if(scores(c).complete)bump(c,"scored");sheet();render();return}
    if(b.dataset.hrBook&&c){set(c.data,"interview.at",b.dataset.hrBook);delete c.data.interview.pickDay;await patch(c,null,true);logAct(c,"note","Interview booked for "+fmtAppt(b.dataset.hrBook));bump(c,"booked");sheet();render();return}
    const a=b.dataset.hr;
    if(a==="close-scrim"&&t!==b)return;
    if(a==="close"||a==="close-scrim"){if(mic){try{mic.stop()}catch(x){}}if(c){clearTimeout(saveT[c.id]);await patch(c,null,true)}openId=null;sheet();render();return}
    if(a==="new"){newForm();return}
    if(a==="play"){showPlay=!showPlay;render();return}
    if(a==="spend"){const mth=$("#spM").value,amt=+$("#spA").value;if(!mth||!amt)return toast("Add the month and amount");const {data,error}=await db.from("hiring_spend").insert({month:mth+"-01",amount:amt,source:"Indeed"}).select().single();if(error)return toast(cleanErr(error));spend.unshift(data);spend.sort((x,y)=>y.month.localeCompare(x.month));render();return}
    if(a==="reset-q"){if(!confirm(`Reset ${editRole} questions to the defaults?`))return;delete cfg.main.questions[editRole];await saveMain(true);render();return}
    if(!c)return;
    if(a==="notfit"){askNotFit(c);return}
    if(a==="text"){const body=prompt(`Text ${c.name.split(" ")[0]}:`,`Hi ${c.name.split(" ")[0]}, this is ${nm(me)} with Yuzu Lighting about the installer job. `);if(body==null)return;
      if(typeof HOOKS.sendText==="function"){try{await HOOKS.sendText(c,body);logAct(c,"sms",body,{via:"auto"});toast("Text sent")}catch(x){toast("Text didn't send")}}
      else{logAct(c,"sms",body,{via:"phone"});location.href=`sms:${tel(c.phone)}?&body=${encodeURIComponent(body)}`}
      if(c.stage==="new")bump(c,"contacted");return}
    if(a==="note"){const v=($("#hrNote").value||"").trim();if(!v)return;$("#hrNote").value="";logAct(c,"note",v);return}
    if(a==="unbook"){const was=get(c.data,"interview.at");c.data.interview.pickDay=was?etDay(was):"";delete c.data.interview.at;await patch(c,null,true);logAct(c,"note","Interview time cleared");sheet();return}
    if(a==="book-custom"){const tm=$("#hrCustT").value,dd=get(c.data,"interview.pickDay");if(!tm||!dd)return toast("Pick a day and a time");const iso=localISO(dd,tm);set(c.data,"interview.at",iso);await patch(c,null,true);logAct(c,"note","Interview booked for "+fmtAppt(iso));bump(c,"booked");sheet();render();return}
    if(a==="load-jobs"){b.textContent="Loading jobs…";loadInstalls();return}
    if(a==="wi-clear"){delete c.data.working.at;delete c.data.working.installId;delete c.data.working.job;await patch(c,null,true);if(installs===null)loadInstalls();sheet();return}
    if(a==="resume"){e.preventDefault();const {data}=await db.storage.from("hiring").createSignedUrl(c.resume_path,600);if(data&&data.signedUrl)window.open(data.signedUrl,"_blank","noopener");else toast("Couldn't open the resume");return}
    if(a==="resume-rm"){if(!confirm("Remove the resume?"))return;await db.storage.from("hiring").remove([c.resume_path]);c.resume_path=null;await patch(c,{resume_path:null},true);sheet();return}
    if(a==="ask-approval"){set(c.data,"decision.requested",new Date().toISOString());await patch(c,null,true);logAct(c,"note","Asked Eric to approve the offer");sheet();render();toast("Sent to Eric for approval");return}
    if(a==="approve"||a==="decline"){set(c.data,"decision.approval",a==="approve"?"approved":"declined");set(c.data,"decision.approvedBy",me);await patch(c,null,true);sheet();render();loadActs(c.id);return}
    if(a==="login"){const em=($("#hrLE").value||"").trim().toLowerCase(),pwd=($("#hrLP").value||"").trim();if(!/^\S+@\S+\.\S+$/.test(em))return toast("Add a valid email");if(pwd.length<8)return toast("Password needs 8+ characters");
      b.disabled=true;b.textContent="Creating…";
      const ses=(await db.auth.getSession()).data.session;
      const r=await fetch("/api/crew-login",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+(ses&&ses.access_token)},body:JSON.stringify({email:em,password:pwd,name:c.name,candidate_id:c.id})});
      const j=await r.json().catch(()=>({}));b.disabled=false;b.textContent="Create login";
      if(!r.ok)return toast(j.error||"Couldn't create the login");
      c.login_email=em;set(c.data,"onboard.crm",true);await patch(c,{login_email:em},true);logAct(c,"system",`Installer in Training login created for ${em}`);
      alert(`Login ready.\n\nEmail: ${em}\nPassword: ${pwd}\n\nGive these to ${c.name.split(" ")[0]}. They sign in at yuzu-delta.vercel.app`);sheet();return}
    if(a==="promote"){if(!c.login_email)return toast("Create their login first");if(!confirm(`Promote ${c.name} to Journeyman installer?`))return;
      const {error}=await db.rpc("hiring_set_tier",{target:c.login_email,tier:"journeyman"});if(error)return toast(cleanErr(error));
      set(c.data,"training.promotedAt",new Date().toISOString());await patch(c,null,true);logAct(c,"system","Promoted to Journeyman installer");sheet();toast("Promoted to Journeyman");return}
    if(a==="delete"){if(!confirm(`Delete ${c.name} for good?`))return;const {error}=await db.from("hiring_candidates").delete().eq("id",c.id);if(error)return toast(cleanErr(error));cands=cands.filter(x=>x.id!==c.id);openId=null;sheet();render();return}
  });
  document.addEventListener("input",e=>{
    const t=e.target;
    if(t.dataset.hp&&openId){const c=C(openId);set(c.data,t.dataset.hp,t.value);patch(c);return}
    if(t.dataset.ed){const m=editQ(),p=t.dataset.ed.replace(/^questions\.[a-z]+\./,""),a=get(m.questions[editRole],p),i=+t.dataset.i;if(t.dataset.f==="_")a[i]=t.value;else a[i][t.dataset.f]=t.value;saveMain();return}
    if(t.dataset.edv){const m=editQ();set(m.questions[editRole],t.dataset.edv.replace(/^questions\.[a-z]+\./,""),t.value);saveMain();return}
    if(t.dataset.pb){cfg.main.playbook=cfg.main.playbook||{};cfg.main.playbook[t.dataset.pb]=t.value;saveMain();return}
    if(t.dataset.avR){const r=cfg.avail.days[t.dataset.avR][+t.dataset.i];r[t.dataset.f]=t.value;saveAvail();return}
    if(t.dataset.ovR){const r=cfg.avail.overrides[t.dataset.ovR].r[+t.dataset.i];r[t.dataset.f]=t.value;saveAvail();return}
  });
  document.addEventListener("change",async e=>{
    const t=e.target;
    if(t.matches("[data-av-day]")){const A=cfg.avail;A.days=A.days||{};A.days[t.dataset.avDay]=t.checked?[{s:"09:00",e:"12:00"}]:[];saveAvail();render();return}
    if(t.matches("[data-av-slot]")){cfg.avail.slot=+t.value;saveAvail();return}
    if(t.matches("[data-av-self]")){cfg.avail.selfBook=t.checked;saveAvail();return}
    if(!openId)return;const c=C(openId);if(!c)return;
    if(t.matches("[data-hr-stage]")){const to=t.value;if(to==="notfit"){t.value=c.stage;askNotFit(c);return}const ok=await setStage(c,to);if(!ok)t.value=c.stage;return}
    if(t.dataset.hf){const k=t.dataset.hf;let v=t.value.trim();if(k==="name"&&!v){t.value=c.name;return toast("Name can't be empty")}
      c[k]=v||null;const ok=await patch(c,{[k]:v||null},true);if(k==="town"&&v){c.distance_mi=null;distance(c)}if(k==="name"||k==="role"||k==="town")softSheet();if(ok)render();return}
    if(t.dataset.hck){set(c.data,t.dataset.hck,t.checked);patch(c);return}
    if(t.dataset.hpv){set(c.data,t.dataset.hpv,t.value||null);patch(c);if(t.value)logAct(c,"note","Left the company on "+fmtDate(t.value));return}
    if(t.matches("[data-hr-pickday]")){set(c.data,"interview.pickDay",t.value);sheet();return}
    if(t.matches("[data-hr-wijob]")){const x=installs.find(j=>j.id===t.value);if(!x)return;set(c.data,"working.at",x.day);set(c.data,"working.installId",x.id);set(c.data,"working.job",[x.customer,x.town].filter(Boolean).join(", "));
      await patch(c,null,true);logAct(c,"note",`Working interview booked: ${fmtAppt(x.day)} on ${c.data.working.job}`);bump(c,"wi_booked");sheet();render();return}
    if(t.matches("[data-hr-resume]")&&t.files[0]){await uploadResume(c,t.files[0]);return}
  });
  document.addEventListener("submit",e=>{if(e.target.id==="hrNew"){e.preventDefault();submitNew(e.target)}});
  document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.id==="hrNote"){e.preventDefault();document.querySelector('[data-hr="note"]')?.click()}});
  // drag and drop between columns (desktop)
  document.addEventListener("dragstart",e=>{const d=e.target.closest&&e.target.closest("[data-hr-drag]");if(d){dragId=d.dataset.hrDrag;e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",dragId)}});
  document.addEventListener("dragover",e=>{const col=e.target.closest&&e.target.closest("[data-hr-col]");if(col&&dragId){e.preventDefault();document.querySelectorAll(".hr-board .col.drop").forEach(x=>x!==col&&x.classList.remove("drop"));col.classList.add("drop")}});
  document.addEventListener("drop",e=>{const col=e.target.closest&&e.target.closest("[data-hr-col]");if(col&&dragId){e.preventDefault();const c=C(dragId);dragId=null;col.classList.remove("drop");if(c)setStage(c,col.dataset.hrCol)}});
  document.addEventListener("dragend",()=>{dragId=null;document.querySelectorAll(".hr-board .col.drop").forEach(x=>x.classList.remove("drop"))});

  /* ---------- Role View: describe the Ops manager role ---------- */
  const OPS_CAN=[[1,"Hiring tab: candidates, interviews, scoring, training"],[1,"Every crew's install jobs, and assigning installers"],[1,"Job details: address, design, controller spot, checklists, photos"],[1,"Create Installer in Training logins, promote to Journeyman"],[1,"Set his own interview hours"],[0,"Prices, deposits, contract amounts"],[0,"Commissions, payroll and pay plans"],[0,"Sales pipeline and Pulse"],[0,"Lead Installer promotions, admin or sales logins"]];
  function fixRoleView(){
    const sec=document.getElementById("rv-role-ops");if(!sec||sec.dataset.hr)return;sec.dataset.hr="1";
    const p=sec.querySelector(".rv-hd p");if(p)p.textContent="Runs hiring and training, assigns installers to jobs and checks every job's documentation. Never sees prices or sales.";
    const ul=sec.querySelector(".rv-info ul");if(ul)ul.innerHTML=OPS_CAN.map(([ok,t])=>`<li class="${ok?"":"no"}">${esc(t)}</li>`).join("");
  }
  new MutationObserver(()=>{if(view==="roles")fixRoleView()}).observe(document.querySelector("main"),{childList:true,subtree:true});

  /* ---------- wiring ---------- */
  const _setView=setView;
  setView=function(v){
    _setView(v);
    const s=$("#v-hiring");s.hidden=view!=="hiring";
    if(view==="hiring"){document.querySelectorAll("main > section").forEach(x=>{if(x.id!=="v-hiring")x.hidden=true});const k=$("#kpis");if(k)k.hidden=true;const nb=$("#newBtn");if(nb)nb.hidden=true;loaded=false;render()}
    else{const nb=$("#newBtn");if(nb&&nb.hidden&&!document.body.classList.contains("installer-only"))nb.hidden=false}
  };
  const _renderAll=renderAll;
  renderAll=function(){if(view==="hiring"){const k=$("#kpis");if(k)k.hidden=true;return}_renderAll()};
  // land the Ops manager on Hiring
  (function first_(n){if(typeof me!=="undefined"&&me&&db&&document.querySelector(".tabs button")){fixTabs();document.body.classList.toggle("hr-ops",myRole==="ops");if(typeof renderTabs==="function")renderTabs();if(myRole==="ops"&&!document.body.classList.contains("installer-only")){if(typeof renderTabs==="function")renderTabs();if(view!=="hiring"&&!myTabs().includes(view))setView("hiring")}return}if(n<120)setTimeout(()=>first_(n+1),250)})(0);
})();
