/* ---------- crm-44.js: Recruiting (Dec 21 2026) ----------
   Team > Recruiting. One page, six views:
     Pipeline  – sales and installer recruits by stage (Intro, Training, Certified, Active, Out; no 1:1 or paperwork step since Dec 22), your personal
                 apply link, a recruit sheet with the stage actions (mark certified, Bosso training request with course picks,
                 Skool invite, portal link by text or email), notes.
     Training  – modules, lessons (video / text / link) and quizzes for the rep portal, in three phases: Intro (pre-portal),
                 Core (must finish + pass to get certified) and Advanced (after certification). Owners/admins edit; changes save as you type.
     Progress  – who is in training, % of core lessons done, quizzes passed, last active.
     Guides    – portal guide pages (e.g. how to get into Skool) built from text, image and link blocks. Images go to the "recruiting" bucket.
     Pay       – commission and override rows from installed jobs (rec_comp), plus the rates and uplines for owners/admins.
     Settings  – apply-page wording and questions, pass mark, and the Bosso email.
   The page updates on its own (realtime + a 20-second check) and has a Refresh button in the header.
   Also here, for everyone: the "Set your password" screen for logins made from the portal (must_change), and "Forgot password?"
   on the sign-in screen (reset link by email).
   Owners/admins see everyone; other team members see only recruits where they are the recruiter or manager.
   Public pages: /join/<code>[/install] (join.html) and /portal/<token> (portal.html). Data: rec_* tables and functions.
   Loaded by crm-41o.js (NAV_PAGES). */
(function(){
  if(typeof setView!=="function"||typeof renderAll!=="function"||window.__rec)return;window.__rec=1;
  TAB_NAMES.recruit="Recruiting";
  function fixTabs(){["owner","admin","sales"].forEach(r=>{const a=ROLE_TABS[r];if(!a||a.includes("recruit"))return;const i=a.indexOf("hiring");a.splice(i>=0?i+1:a.length,0,"recruit")})}
  // Ops manager: crm-36 trims the ops menu to its own list on every redraw, which would drop Recruiting.
  // So the ops list is read through a getter that always hands back a copy with Recruiting right after Hiring.
  (function(){const d=Object.getOwnPropertyDescriptor(ROLE_TABS,"ops");if(!ROLE_TABS.ops||(d&&d.get))return;let o=ROLE_TABS.ops;
    Object.defineProperty(ROLE_TABS,"ops",{configurable:true,enumerable:true,get(){const c=o.filter(k=>k!=="recruit"),i=c.indexOf("hiring");c.splice(i>=0?i+1:c.length,0,"recruit");return c},set(v){o=v}})})();
  fixTabs();setTimeout(fixTabs,1200);
  if(typeof renderTabs==="function"){const _rt=renderTabs;renderTabs=function(){fixTabs();return _rt.apply(this,arguments)}}
  document.querySelector("main").insertAdjacentHTML("beforeend",'<section id="v-recruit" hidden></section>');
  document.head.insertAdjacentHTML("beforeend",`<style>
  #v-recruit[hidden]{display:none!important}
  #v-recruit{display:grid;gap:14px;width:100%}
  .rc-hd{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.rc-hd h2{font-family:var(--display);margin:0;font-size:24px}
  .rc-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.rc-grow{flex:1;min-width:0}
  .rc-card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px;display:grid;gap:10px}
  .rc-card h3{font-family:var(--display);margin:0;font-size:17px}
  .rc-mute{color:var(--mute);font-size:13px}
  .rc-link{font:12.5px/1.4 ui-monospace,monospace;word-break:break-all;background:var(--raise);border:1px solid var(--line);border-radius:10px;padding:8px 10px}
  .rc-funnel{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px}
  .rc-st{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 12px;text-align:left;cursor:pointer;display:grid;gap:2px}
  .rc-st[aria-pressed=true]{border-color:var(--glow);box-shadow:0 0 0 1px var(--glow)}
  .rc-st b{font-family:var(--display);font-size:22px;font-variant-numeric:tabular-nums}.rc-st span{font-size:12px;color:var(--mute);font-weight:600}.rc-st small{font-size:11px;color:var(--faint)}
  .rc-list{display:grid;gap:6px}
  .rc-item{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:flex;gap:8px 12px;align-items:center;flex-wrap:wrap;cursor:pointer;text-align:left;width:100%}
  .rc-item:hover{border-color:var(--faint)}.rc-item b{font-weight:600}
  .rc-tag{font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;padding:2px 7px;border-radius:6px;background:var(--raise);color:var(--mute);border:1px solid var(--line)}
  .rc-tag.ok{color:var(--ok)}.rc-tag.warn{color:var(--warn)}.rc-tag.bad{color:var(--bad)}
  .rc-in,.rc-ta,.rc-sel{background:var(--raise);border:1px solid var(--line);border-radius:9px;padding:8px 10px;width:100%;min-width:0;color:var(--ink)}
  .rc-ta{min-height:70px;resize:vertical}
  .rc-f{display:grid;gap:4px;font-size:12px;color:var(--mute);min-width:0}
  .rc-g2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.rc-g3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
  @media(max-width:640px){.rc-g2,.rc-g3{grid-template-columns:1fr}}
  .rc-scrim{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:21;display:flex;justify-content:flex-end}
  .rc-sheet{width:min(540px,100%);height:100%;background:var(--panel);border-left:1px solid var(--line);overflow-y:auto;padding:16px 18px calc(24px + env(safe-area-inset-bottom,0px));padding-top:max(16px,env(safe-area-inset-top,0px));display:grid;gap:14px;align-content:start}
  .rc-kv{display:grid;grid-template-columns:110px 1fr;gap:4px 10px;font-size:14px}.rc-kv span{color:var(--mute)}
  .rc-qa{font-size:14px;display:grid;gap:8px}.rc-qa div b{display:block;font-size:12.5px;color:var(--mute);font-weight:600}
  .rc-log{display:grid;gap:6px;font-size:13px}.rc-log div{border-left:2px solid var(--line);padding-left:10px}.rc-log time{display:block;font-size:11px;color:var(--faint)}
  .rc-bar{height:6px;border-radius:3px;background:var(--line);overflow:hidden;min-width:70px}.rc-bar i{display:block;height:100%;background:var(--glow)}
  .rc-les{border:1px solid var(--line);border-radius:10px;padding:10px;display:grid;gap:8px}
  .rc-tbl{overflow-x:auto}.rc-tbl td,.rc-tbl th{padding:8px 12px}
  .rc-blk{border:1px dashed var(--line);border-radius:10px;padding:10px;display:grid;gap:8px}.rc-blk img{max-width:220px;border-radius:8px;display:block}
  </style>`);

  const $=s=>document.querySelector(s),V=()=>$("#v-recruit");
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const say=m=>{try{toast(m)}catch(e){}};
  const who=()=>{try{return String(me||"").toLowerCase()}catch(e){return ""}};
  const adm=()=>{try{return isAdmin()}catch(e){return false}};
  const C=window.YUZU_CONFIG||{},ORIGIN=location.origin;
  const tm=()=>{try{return Array.isArray(team)?team:[]}catch(e){return []}};
  const nameOf=e=>{if(!e)return "";const t=tm().find(x=>String(x.email||"").toLowerCase()===String(e).toLowerCase());return (t&&t.name)||String(e).split("@")[0]};
  const fmtPhone=p=>{const d=String(p||"").replace(/\D/g,"").slice(-10);return d.length===10?`(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6)}`:(p||"")};
  const day=iso=>iso?new Date(iso).toLocaleDateString("en-US",{timeZone:"America/New_York",month:"short",day:"numeric"}):"";
  const when=iso=>iso?new Date(iso).toLocaleString("en-US",{timeZone:"America/New_York",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}):"";
  const daysAgo=iso=>iso?Math.floor((Date.now()-new Date(iso).getTime())/864e5):null;
  const money=n=>n==null?"":"$"+Number(n).toLocaleString("en-US",{maximumFractionDigits:0});
  const STAGES=[["applied","Intro","Working through the intro lessons"],["training","Training","Requesting their Bosso account and training on Skool"],["certified","Certified","Cleared to work"],["active","Active","In the field"],["out","Out","Not a fit or ghosted"]];
  const SNAME={applied:"Intro",ready:"Intro",approved:"Training",training:"Training",certified:"Certified",active:"Active",notfit:"Not a fit",ghosted:"Ghosted"};
  const inStage=(r,s)=>s==="out"?(r.stage==="notfit"||r.stage==="ghosted"):s==="applied"?(r.stage==="applied"||r.stage==="ready"):s==="training"?(r.stage==="training"||r.stage==="approved"):r.stage===s;
  const portal=r=>ORIGIN+"/portal/"+r.token;

  let S={tab:"pipe",at:"",trackSet:false,track:"sales",stage:"training",q:"",rows:[],code:"",loaded:false,err:"",open:null,act:[],mods:[],les:[],qs:[],guides:[],cfg:null,comp:null,pay:null,upl:[],adding:false,busy:false,stalled:false};
  const cur=()=>S.rows.find(r=>r.id===S.open);

  async function load(){
    const [b,c]=await Promise.all([db.rpc("rec_board"),S.code?Promise.resolve({data:S.code}):db.rpc("rec_my_link")]);
    S.rows=b.data||[];S.code=c.data||"";S.err=[b,c].map(x=>x.error&&x.error.message).filter(Boolean).join(" · ");S.loaded=true;
    S.at=new Date().toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"});
    if(S.open&&!cur())S.open=null;
    paint();
  }
  async function loadTrain(){
    const [m,l,q]=await Promise.all([db.from("rec_modules").select("*").order("sort").order("created_at"),db.from("rec_lessons").select("*").order("sort").order("created_at"),adm()?db.from("rec_questions").select("*").order("sort"):Promise.resolve({data:[]})]);
    S.mods=m.data||[];S.les=l.data||[];S.qs=q.data||[];paint();
  }
  async function loadGuides(){const g=await db.from("rec_guides").select("*").order("sort").order("title");S.guides=g.data||[];paint()}
  async function loadCfg(){if(!adm())return;const r=await db.from("rec_config").select("*");const d={};(r.data||[]).forEach(x=>d[x.id]=x.data||{});S.cfg=d.main||{};S.comp=d.comp||{};paint()}
  async function loadPay(){
    const [p,u]=await Promise.all([db.rpc("rec_comp"),adm()?db.from("rec_upline").select("*").order("email"):Promise.resolve({data:[]})]);
    S.pay=p.data||[];S.upl=u.data||[];if(p.error)S.err=p.error.message;if(adm()&&!S.comp)await loadCfg();paint();
  }
  async function loadAct(){const id=S.open;if(!id)return;const r=await db.from("rec_activity").select("*").eq("recruit_id",id).order("id",{ascending:false}).limit(60);if(S.open===id){S.act=r.data||[];paint()}}
  async function fn(body){
    const s=await db.auth.getSession(),tok=s&&s.data&&s.data.session&&s.data.session.access_token;
    try{const r=await fetch(C.supabaseUrl+"/functions/v1/recruit-mail",{method:"POST",headers:{"Content-Type":"application/json",apikey:C.supabaseAnonKey,Authorization:"Bearer "+tok},body:JSON.stringify(body)});return await r.json()}catch(e){return {ok:false,error:"Couldn't reach the email service."}}
  }

  /* ---------- Pipeline ---------- */
  function pipeHtml(){
    const rows=S.rows.filter(r=>r.track===S.track),tot=rows.length,q=S.q.trim().toLowerCase();
    const link=ORIGIN+"/join/"+S.code+(S.track==="installer"?"/install":"");
    const list=rows.filter(r=>inStage(r,S.stage)&&(!q||[r.name,r.phone,r.email,r.town].join(" ").toLowerCase().includes(q)));
    const reached=i=>rows.filter(r=>{const k=["applied","training","certified","active"].indexOf(r.stage==="ready"?"applied":r.stage==="approved"?"training":r.stage);return k>=i}).length;
    return `<div class="rc-card"><div class="rc-row"><h3 class="rc-grow">Your ${S.track==="installer"?"installer":"sales"} apply link</h3>
        <button class="btn sm primary" type="button" data-rc="copy" data-v="${E(link)}">Copy link</button>
        <a class="btn sm ghost" href="/portal/preview?track=${S.track}&stage=training" target="_blank" rel="noopener">View as rep</a></div>
      <div class="rc-link">${E(link)}</div><div class="rc-mute">Anyone who applies through this link is credited to you. Send it by text, put it in a bio, or turn it into a QR code.</div></div>
    <div class="rc-funnel">${STAGES.map((s,i)=>{const n=rows.filter(r=>inStage(r,s[0])).length,cv=i>0&&i<5&&tot?Math.round(reached(i)*100/tot)+"% got here":i===0?tot+" applied in all":"";
      return `<button class="rc-st" type="button" data-rc="stage" data-v="${s[0]}" aria-pressed="${S.stage===s[0]}" title="${E(s[2])}"><span>${s[1]}</span><b>${n}</b><small>${cv}</small></button>`}).join("")}</div>
    <div class="rc-row"><input class="search rc-grow" id="rcQ" placeholder="Search name, phone, email or town" value="${E(S.q)}"><button class="btn sm" type="button" data-rc="add">Add someone</button></div>
    ${S.adding?`<div class="rc-card"><h3>Add a recruit</h3><div class="rc-g3"><label class="rc-f">Name<input class="rc-in" id="rcAN"></label><label class="rc-f">Phone<input class="rc-in" id="rcAP" inputmode="tel"></label><label class="rc-f">Email<input class="rc-in" id="rcAE" type="email"></label></div>
      <div class="rc-row"><button class="btn sm primary" type="button" data-rc="addSave">Add to ${S.track==="installer"?"installers":"sales"}</button><button class="btn sm ghost" type="button" data-rc="add">Cancel</button><span class="rc-mute">They're added with you as recruiter. Text them their portal link from their sheet.</span></div></div>`:""}
    <div class="rc-list">${list.length?list.slice(0,200).map(itemHtml).join("")+(list.length>200?`<div class="rc-mute">Showing the newest 200 of ${list.length}. Search to narrow it down.</div>`:""):`<div class="empty"><h3>Nobody here</h3><p>${tot?"No recruits in this stage.":"Share your apply link to get your first applicants."}</p></div>`}</div>`;
  }
  function itemHtml(r){
    const d=daysAgo((r.stage_at||{})[r.stage]||r.created_at),tags=[];
    if(r.stage==="training"&&r.lessons_total)tags.push(`<span class="rc-bar" style="width:70px"><i style="width:${Math.round(r.lessons_done*100/r.lessons_total)}%"></i></span><span class="rc-mute">${r.lessons_done}/${r.lessons_total}</span>`);
    if(["approved","training"].includes(r.stage))tags.push((r.bosso||{}).requested_at?'<span class="rc-tag ok">Bosso requested</span>':(r.bosso||{}).queued_at?'<span class="rc-tag warn">Send Bosso request</span>':'<span class="rc-tag">Hasn\'t requested account</span>');
    if(r.stage==="notfit"||r.stage==="ghosted")tags.push(`<span class="rc-tag bad">${SNAME[r.stage]}</span>`);
    return `<button class="rc-item" type="button" data-rc="open" data-v="${E(r.id)}"><b>${E(r.name||"No name")}</b><span class="rc-mute">${E([r.town,r.state].filter(Boolean).join(", "))}</span>${tags.join("")}
      <span class="rc-mute" style="margin-left:auto">${adm()&&r.recruiter_email?E(nameOf(r.recruiter_email))+" · ":""}${d===0?"today":d+"d in stage"}</span></button>`;
  }
  function sheetHtml(){
    const r=cur();if(!r)return "";
    const ph=String(r.phone||"").replace(/\D/g,"").slice(-10),first=String(r.name||"").split(" ")[0],docs=r.docs||{},bo=r.bosso||{},sk=r.skool||{},ans=r.answers||{};
    const txt=`Hi ${first}, here's your Yuzu Lighting portal: ${portal(r)}`;
    const a=[];
    if(r.stage==="applied"||r.stage==="ready")a.push(`<button class="btn sm primary" type="button" data-rc="set" data-v="approve">Skip the intro · Open training</button><button class="btn sm ghost" type="button" data-rc="set" data-v="notfit">Not a fit</button><button class="btn sm ghost" type="button" data-rc="set" data-v="ghosted">Ghosted</button>`);
    if(r.stage==="approved")a.push(`<button class="btn sm primary" type="button" data-rc="set" data-v="approve">Open training</button>`);
    if(r.stage==="training")a.push(`<button class="btn sm primary" type="button" data-rc="set" data-v="certify">Mark certified</button><button class="btn sm ghost" type="button" data-rc="set" data-v="notfit">Not a fit</button><button class="btn sm ghost" type="button" data-rc="set" data-v="ghosted">Ghosted</button>`);
    if(r.stage==="certified")a.push(`<button class="btn sm primary" type="button" data-rc="set" data-v="active">Mark active in the field</button>`);
    if(r.stage==="notfit"||r.stage==="ghosted")a.push(`<button class="btn sm" type="button" data-rc="set" data-v="reopen">Reopen</button>`);
    const tmOpts=sel=>`<option value="">Nobody</option>`+tm().map(t=>`<option value="${E(String(t.email).toLowerCase())}"${String(t.email).toLowerCase()===String(sel||"").toLowerCase()?" selected":""}>${E(t.name||t.email)}</option>`).join("");
    return `<div class="rc-scrim" data-rc-scrim><div class="rc-sheet" role="dialog" aria-label="Recruit">
      <div class="rc-row"><h2 class="rc-grow" style="font-family:var(--display);margin:0;font-size:22px">${E(r.name||"No name")}</h2><span class="rc-tag">${r.track==="installer"?"Installer":"Sales"} · ${SNAME[r.stage]||r.stage}</span><button class="x" type="button" data-rc="close" aria-label="Close">×</button></div>
      <div class="rc-row">${ph?`<a class="btn sm" href="tel:+1${ph}">Call</a><a class="btn sm" href="sms:+1${ph}">Text</a>`:""}${r.email?`<a class="btn sm" href="mailto:${E(r.email)}">Email</a>`:""}</div>
      <div class="rc-kv"><span>Phone</span><b>${E(fmtPhone(r.phone))||"—"}</b><span>Email</span><b>${E(r.email)||"—"}</b><span>Town</span><b>${E([r.town,r.state].filter(Boolean).join(", "))||"—"}</b><span>Applied</span><b>${day(r.created_at)} · ${E(r.source||"")}</b><span>Last in portal</span><b>${r.last_seen_at?when(r.last_seen_at):"Not yet"}</b>
        ${adm()?`<span>Recruiter</span><select class="rc-sel" data-rc-up="recruiter_email">${tmOpts(r.recruiter_email)}</select><span>Manager</span><select class="rc-sel" data-rc-up="manager_email">${tmOpts(r.manager_email)}</select>`:`<span>Recruiter</span><b>${E(nameOf(r.recruiter_email))||"—"}</b>`}</div>
      <div class="rc-card"><h3>Next step</h3><div class="rc-row">${a.join("")||'<span class="rc-mute">Nothing to do here.</span>'}</div>
        ${r.stage==="training"?`<div class="rc-mute">Mark them certified once they've finished the Bosso course on Skool. That opens their CRM login in the portal.${r.lessons_total?" Finishing every lesson and quiz here certifies them automatically.":""}</div>`:""}
        ${r.lessons_total&&(r.stage==="training"||r.stage==="certified"||r.stage==="active")?`<div class="rc-mute">Core lessons ${r.lessons_done}/${r.lessons_total} · quizzes ${r.quizzes_passed}/${r.quizzes_total}</div>`:""}</div>
      ${["approved","training","certified","active"].includes(r.stage)?`<div class="rc-card"><h3>Bosso training</h3>
        ${bo.requested_at?`<div class="rc-mute">Requested ${when(bo.requested_at)} by ${bo.by==="recruit"?E(first)+" (Request account button)":E(nameOf(bo.by))}, sent to ${E(bo.to)}${bo.courses?": "+E(bo.courses):""}.</div>`:`<div class="rc-row"><label class="rc-row"><input type="checkbox" id="rcBT" ${r.track==="installer"?"checked":""}> Technician training course</label><label class="rc-row"><input type="checkbox" id="rcBSl" ${r.track==="sales"?"checked":""}> Sales training course</label></div>
          <div class="rc-row"><button class="btn sm primary" type="button" data-rc="bosso">Email Bosso the request</button><span class="rc-mute">${bo.queued_at?E(first)+" pressed Request account "+when(bo.queued_at)+", but today's limit was reached. Send it here.":E(first)+" sends this from the portal with the Request account button. You can also send it here"+(r.email?".":" (add their email first).")}</span></div>`}
        ${r.track==="installer"?`<div class="rc-row">${sk.invited_at?`<span class="rc-tag ok">Skool invite sent ${day(sk.invited_at)}</span>`:`<button class="btn sm" type="button" data-rc="set" data-v="skool">Mark Skool invite sent</button>`}</div>`:""}</div>`:""}
      <div class="rc-card"><h3>Their portal</h3><div class="rc-link">${E(portal(r))}</div><div class="rc-row"><button class="btn sm" type="button" data-rc="copy" data-v="${E(portal(r))}">Copy link</button>${ph?`<a class="btn sm" href="sms:+1${ph}?&body=${encodeURIComponent(txt)}">Text it</a>`:""}${r.email?`<button class="btn sm" type="button" data-rc="mail">Email it</button>`:""}</div></div>
      ${adm()?`<div class="rc-card"><h3>CRM login</h3><div class="rc-row"><input class="rc-in rc-grow" id="rcLE" type="email" placeholder="Their CRM login email" value="${E(r.login_email||"")}"><button class="btn sm" type="button" data-rc="login">Save</button></div><div class="rc-mute">Link their CRM login once you add them on the Team page. That's what ties their installs to ${E(nameOf(r.recruiter_email)||"their recruiter")} for overrides.</div></div>`:""}
      ${Object.keys(ans).length?`<div class="rc-card"><h3>Application</h3><div class="rc-qa">${Object.keys(ans).map(k=>`<div><b>${E(k)}</b>${E(ans[k])}</div>`).join("")}</div></div>`:""}
      <div class="rc-card"><h3>Notes and history</h3><div class="notebar"><input id="rcNote" placeholder="Add a note"><button class="btn sm" type="button" data-rc="note">Add</button></div>
        <div class="rc-log">${S.act.map(x=>`<div><time>${when(x.at)} · ${E(x.by==="applicant"||x.by==="recruit"?first:nameOf(x.by))}</time>${E(x.body)}</div>`).join("")||'<span class="rc-mute">No history yet.</span>'}</div></div>
      ${adm()?`<div><button class="btn sm danger" type="button" data-rc="del">Delete this recruit</button></div>`:""}
    </div></div>`;
  }

  /* ---------- Training ---------- */
  const PH=[["pre","Intro (pre-portal)","Open the moment someone applies. Finishing it opens their training. With no intro lessons, training opens the moment they apply."],["core","Core training","Optional. Opens with training, next to the Skool guide. If you add lessons here, finishing all of them certifies the recruit automatically."],["advanced","Advanced","Opens after certification. Long-term training."]];
  function trainHtml(){
    const ed=adm(),f=(t,id,k,v,extra)=>`data-rc-f="${t}:${E(id)}:${k}" ${extra||""}`;
    return PH.map(p=>{
      const ms=S.mods.filter(m=>m.phase===p[0]&&(m.track==="both"||m.track===S.track));
      return `<div class="rc-card"><div class="rc-row"><h3 class="rc-grow">${p[1]}</h3>${ed?`<button class="btn sm" type="button" data-rc="modAdd" data-v="${p[0]}">Add module</button>`:""}</div><div class="rc-mute">${p[2]}</div>
      ${ms.map(m=>{const ls=S.les.filter(l=>l.module_id===m.id),qs=S.qs.filter(q=>q.module_id===m.id);
        if(!ed)return `<div class="rc-les"><b>${E(m.title)}</b>${ls.map(l=>`<div class="rc-mute">${E(l.title)}${l.minutes?" · "+l.minutes+" min":""}</div>`).join("")||'<div class="rc-mute">No lessons yet.</div>'}</div>`;
        return `<div class="rc-les"><div class="rc-g3"><label class="rc-f">Module title<input class="rc-in" value="${E(m.title)}" ${f("rec_modules",m.id,"title")}></label>
          <label class="rc-f">Who sees it<select class="rc-sel" ${f("rec_modules",m.id,"track")}>${[["both","Sales and installers"],["sales","Sales only"],["installer","Installers only"]].map(o=>`<option value="${o[0]}"${m.track===o[0]?" selected":""}>${o[1]}</option>`).join("")}</select></label>
          <label class="rc-f">Phase<select class="rc-sel" ${f("rec_modules",m.id,"phase")}>${PH.map(o=>`<option value="${o[0]}"${m.phase===o[0]?" selected":""}>${o[1]}</option>`).join("")}</select></label></div>
          <div class="rc-row"><label class="rc-f rc-grow">Short description<input class="rc-in" value="${E(m.blurb||"")}" ${f("rec_modules",m.id,"blurb")}></label><label class="rc-f" style="width:80px">Order<input class="rc-in" type="number" value="${m.sort}" ${f("rec_modules",m.id,"sort")}></label>
            <label class="rc-row rc-mute"><input type="checkbox" ${m.published?"checked":""} ${f("rec_modules",m.id,"published")}> Live</label><button class="btn sm danger" type="button" data-rc="modDel" data-v="${E(m.id)}">Delete module</button></div>
          ${ls.map(l=>`<div class="rc-blk"><div class="rc-g3"><label class="rc-f">Lesson title<input class="rc-in" value="${E(l.title)}" ${f("rec_lessons",l.id,"title")}></label>
              <label class="rc-f">Type<select class="rc-sel" ${f("rec_lessons",l.id,"kind")}>${[["video","Video"],["text","Text"],["link","Link"]].map(o=>`<option value="${o[0]}"${l.kind===o[0]?" selected":""}>${o[1]}</option>`).join("")}</select></label>
              <label class="rc-f">Minutes<input class="rc-in" type="number" value="${l.minutes==null?"":l.minutes}" ${f("rec_lessons",l.id,"minutes")}></label></div>
            <label class="rc-f">${l.kind==="link"?"Link":"Video link (YouTube, Vimeo, Loom or an .mp4)"}<input class="rc-in" value="${E(l.url||"")}" placeholder="https://" ${f("rec_lessons",l.id,"url")}></label>
            <label class="rc-f">Notes under the video (or the lesson text)<textarea class="rc-ta" ${f("rec_lessons",l.id,"body")}>${E(l.body||"")}</textarea></label>
            <div class="rc-row"><label class="rc-f" style="width:80px">Order<input class="rc-in" type="number" value="${l.sort}" ${f("rec_lessons",l.id,"sort")}></label><button class="btn sm danger" type="button" data-rc="lesDel" data-v="${E(l.id)}">Delete lesson</button></div></div>`).join("")}
          ${qs.map((q,i)=>`<div class="rc-blk"><label class="rc-f">Quiz question ${i+1}<input class="rc-in" value="${E(q.prompt)}" ${f("rec_questions",q.id,"prompt")}></label>
            <label class="rc-f">Answer choices, one per line<textarea class="rc-ta" ${f("rec_questions",q.id,"options")}>${E((q.options||[]).join("\n"))}</textarea></label>
            <div class="rc-row"><label class="rc-f" style="width:200px">Right answer<select class="rc-sel" ${f("rec_questions",q.id,"answer")}>${(q.options||[]).map((o,j)=>`<option value="${j}"${q.answer===j?" selected":""}>${j+1}. ${E(String(o).slice(0,40))}</option>`).join("")}</select></label><button class="btn sm danger" type="button" data-rc="qDel" data-v="${E(q.id)}">Delete question</button></div></div>`).join("")}
          <div class="rc-row"><button class="btn sm" type="button" data-rc="lesAdd" data-v="${E(m.id)}">Add lesson</button><button class="btn sm" type="button" data-rc="qAdd" data-v="${E(m.id)}">Add quiz question</button></div></div>`}).join("")||'<div class="rc-mute">No modules here yet.</div>'}</div>`}).join("");
  }

  /* ---------- Progress ---------- */
  function progHtml(){
    let rows=S.rows.filter(r=>r.track===S.track&&["approved","training","certified","active"].includes(r.stage));
    if(S.stalled)rows=rows.filter(r=>r.stage==="training"&&(daysAgo(r.last_seen_at)==null||daysAgo(r.last_seen_at)>=3));
    rows=rows.slice().sort((a,b)=>(b.lessons_total?b.lessons_done/b.lessons_total:0)-(a.lessons_total?a.lessons_done/a.lessons_total:0));
    return `<div class="rc-row"><label class="rc-row rc-mute"><input type="checkbox" id="rcStall" ${S.stalled?"checked":""}> Only stalled (in training, 3+ days quiet)</label></div>
    <div class="panel rc-tbl"><table><thead><tr><th>Name</th><th>Stage</th><th>Core lessons</th><th>Quizzes</th><th>Last active</th>${adm()?"<th>Recruiter</th>":""}</tr></thead><tbody>
    ${rows.map(r=>{const p=r.lessons_total?Math.round(r.lessons_done*100/r.lessons_total):0,d=daysAgo(r.last_seen_at);
      return `<tr data-rc="open" data-v="${E(r.id)}" style="cursor:pointer"><td><b>${E(r.name)}</b></td><td>${SNAME[r.stage]}</td><td><div class="rc-row"><span class="rc-bar" style="width:90px"><i style="width:${p}%"></i></span>${p}% <span class="rc-mute">${r.lessons_done}/${r.lessons_total}</span></div></td><td>${r.quizzes_passed}/${r.quizzes_total}</td><td>${d==null?"Never":d===0?"Today":d+"d ago"}</td>${adm()?`<td>${E(nameOf(r.recruiter_email))}</td>`:""}</tr>`}).join("")||`<tr><td colspan="6" class="rc-mute">Nobody in training yet.</td></tr>`}
    </tbody></table></div>`;
  }

  /* ---------- Guides ---------- */
  function guidesHtml(){
    if(!adm())return S.guides.map(g=>`<div class="rc-card"><h3>${E(g.title)}</h3>${(g.blocks||[]).map(b=>b.type==="image"?`<img src="${E(b.url)}" alt="" style="max-width:100%;border-radius:10px">`:`<div style="white-space:pre-wrap">${E(b.text)}</div>`).join("")}</div>`).join("")||'<div class="rc-mute">No guides yet.</div>';
    return `<div class="rc-row"><button class="btn sm primary" type="button" data-rc="gAdd">New guide</button><span class="rc-mute">Guides show in the portal as soon as training opens. Build each one from text, images and links.</span></div>`+
    S.guides.map(g=>`<div class="rc-card"><div class="rc-g3"><label class="rc-f">Title<input class="rc-in" value="${E(g.title)}" data-rc-g="${E(g.id)}:title"></label>
        <label class="rc-f">Who sees it<select class="rc-sel" data-rc-g="${E(g.id)}:track">${[["both","Sales and installers"],["sales","Sales only"],["installer","Installers only"]].map(o=>`<option value="${o[0]}"${g.track===o[0]?" selected":""}>${o[1]}</option>`).join("")}</select></label>
        <label class="rc-row rc-mute" style="align-self:end"><input type="checkbox" ${g.published?"checked":""} data-rc-g="${E(g.id)}:published"> Live in the portal</label></div>
      ${(g.blocks||[]).map((b,i)=>`<div class="rc-blk">${b.type==="image"?`<img src="${E(b.url)}" alt="">`:b.type==="link"?`<div class="rc-g2"><label class="rc-f">Button text<input class="rc-in" value="${E(b.text||"")}" data-rc-b="${E(g.id)}:${i}:text"></label><label class="rc-f">Link<input class="rc-in" value="${E(b.url||"")}" placeholder="https://" data-rc-b="${E(g.id)}:${i}:url"></label></div>`:`<textarea class="rc-ta" data-rc-b="${E(g.id)}:${i}:text" placeholder="Write the step">${E(b.text||"")}</textarea>`}
        <div class="rc-row"><button class="btn sm ghost" type="button" data-rc="bUp" data-v="${E(g.id)}:${i}">Move up</button><button class="btn sm ghost" type="button" data-rc="bDown" data-v="${E(g.id)}:${i}">Move down</button><button class="btn sm danger" type="button" data-rc="bDel" data-v="${E(g.id)}:${i}">Remove</button></div></div>`).join("")}
      <div class="rc-row"><button class="btn sm" type="button" data-rc="bAdd" data-v="${E(g.id)}:text">Add text</button><label class="btn sm" style="cursor:pointer">Add image<input type="file" accept="image/*" hidden data-rc-img="${E(g.id)}"></label><button class="btn sm" type="button" data-rc="bAdd" data-v="${E(g.id)}:link">Add link</button>
        <a class="btn sm ghost" href="/portal/preview?track=${g.track==="sales"?"sales":"installer"}&stage=training" target="_blank" rel="noopener">Preview</a><button class="btn sm danger" type="button" data-rc="gDel" data-v="${E(g.id)}" style="margin-left:auto">Delete guide</button></div></div>`).join("");
  }

  /* ---------- Pay ---------- */
  function payHtml(){
    if(!S.pay)return '<div class="rc-mute">Loading pay…</div>';
    const rows=S.pay,c=S.comp||{},mine=who();
    const sum=f=>rows.reduce((a,r)=>a+(+f(r)||0),0);
    const myClose=sum(r=>r.closer_email===mine?r.closer_pay:0),myOv=sum(r=>(r.recruiter_email===mine?+r.recruiter_pay||0:0)+(r.manager_email===mine?+r.manager_pay||0:0));
    let h=`<div class="kpis"><div class="kpi lit"><div class="lab">Your commission</div><div class="val">${money(myClose)}</div><div class="sub">Overage on your installed jobs</div></div>
      <div class="kpi"><div class="lab">Your overrides</div><div class="val">${money(myOv)}</div><div class="sub">Per foot on your team's installs</div></div>
      <div class="kpi"><div class="lab">Installed jobs</div><div class="val">${rows.length}</div><div class="sub">${Math.round(sum(r=>r.feet)).toLocaleString()} ft</div></div>
      ${adm()?`<div class="kpi"><div class="lab">Company share on leads</div><div class="val">${money(sum(r=>r.company_share))}</div><div class="sub">50/50 overage on company leads</div></div>`:""}</div>`;
    if(adm()){
      const by={};rows.forEach(r=>{const add=(e,k,v)=>{if(!e||!v)return;(by[e]=by[e]||{c:0,o:0,ft:0})[k]+=+v};add(r.closer_email,"c",r.closer_pay);add(r.closer_email,"ft",r.feet);add(r.recruiter_email,"o",r.recruiter_pay);add(r.manager_email,"o",r.manager_pay)});
      h+=`<div class="panel rc-tbl"><div class="hd"><h2>By person</h2></div><table><thead><tr><th>Person</th><th class="num">Feet sold</th><th class="num">Commission</th><th class="num">Overrides</th><th class="num">Total</th></tr></thead><tbody>${Object.keys(by).map(e=>`<tr><td>${E(nameOf(e))}</td><td class="num">${Math.round(by[e].ft)}</td><td class="num">${money(by[e].c)}</td><td class="num">${money(by[e].o)}</td><td class="num owed">${money(by[e].c+by[e].o)}</td></tr>`).join("")||'<tr><td colspan="5" class="rc-mute">No installed jobs with a closer yet.</td></tr>'}</tbody></table></div>`;
    }
    h+=`<div class="panel rc-tbl"><div class="hd"><h2>Installed jobs</h2><p>Baseline is feet × the per-foot rate. The rep keeps what they sold above it; on company leads that overage is split with the company.</p></div><table><thead><tr><th>Installed</th><th>Customer</th><th>Closer</th><th>Lead</th><th class="num">Feet</th><th class="num">Price</th><th class="num">Baseline</th><th class="num">Rep pay</th><th class="num">Recruiter</th><th class="num">Manager</th></tr></thead><tbody>
      ${rows.map(r=>`<tr><td>${day(r.installed_on+"T12:00:00")}</td><td>${E(r.customer||"—")}</td><td>${E(r.closer||nameOf(r.closer_email)||"—")}</td><td>${r.self_gen?"Self-gen":"Company"} <span class="rc-mute">${E(r.source||"")}</span></td><td class="num">${Math.round(r.feet)}</td><td class="num">${money(r.price)}</td><td class="num">${money(r.baseline)}</td><td class="num owed">${money(r.closer_pay)}</td><td class="num">${r.recruiter_pay!=null?money(r.recruiter_pay):""}</td><td class="num">${r.manager_pay!=null?money(r.manager_pay):""}</td></tr>`).join("")||'<tr><td colspan="10" class="rc-mute">No installed jobs yet.</td></tr>'}</tbody></table></div>`;
    if(adm()){
      const n=(k,l,step)=>`<label class="rc-f">${l}<input class="rc-in" type="number" step="${step||"0.01"}" value="${c[k]==null?"":c[k]}" data-rc-c="${k}"></label>`;
      h+=`<div class="rc-card"><h3>Rates</h3><div class="rc-g3">${n("baseline_self","Baseline $/ft, self-gen (D2D)")}${n("baseline_lead","Baseline $/ft, company lead")}${n("company_split","Company's share of overage on leads (0.5 = half)")}
        ${n("override_recruiter","Recruiter override $/ft")}${n("override_manager","Manager override $/ft")}${n("override_from_install","Overrides start at install #","1")}</div>
        <div class="rc-g2"><label class="rc-f">Lead sources that count as self-gen (comma separated)<input class="rc-in" value="${E((c.self_sources||[]).join(", "))}" data-rc-c="self_sources"></label>
          <div class="rc-row" style="align-self:end"><label class="rc-row rc-mute"><input type="checkbox" ${c.setter_on?"checked":""} data-rc-c="setter_on"> Split with a human setter</label><label class="rc-f" style="width:140px">Setter's share<input class="rc-in" type="number" step="0.01" value="${c.setter_split==null?"":c.setter_split}" data-rc-c="setter_split"></label></div></div>
        <div class="rc-row"><button class="btn sm primary" type="button" data-rc="compSave">Save rates</button><span class="rc-mute">Override rates are starting numbers. Set them to what you want to pay.</span></div></div>
      <div class="rc-card"><h3>Uplines</h3><div class="rc-mute">Who earns overrides on each rep's installs. Recruits fill in on their own once you link their CRM login; add existing reps here.</div>
        ${S.upl.map(u=>`<div class="rc-g3"><div class="rc-f">Rep<b style="color:var(--ink);font-size:14px">${E(nameOf(u.email))} <span class="rc-mute">${E(u.email)}</span></b></div><label class="rc-f">Recruiter<input class="rc-in" value="${E(u.recruiter_email||"")}" data-rc-u="${E(u.email)}:recruiter_email"></label><label class="rc-f">Manager<input class="rc-in" value="${E(u.manager_email||"")}" data-rc-u="${E(u.email)}:manager_email"></label></div>`).join("")}
        <div class="rc-row"><input class="rc-in rc-grow" id="rcUE" type="email" placeholder="Rep's CRM login email"><button class="btn sm" type="button" data-rc="uAdd">Add rep</button></div></div>`;
    }
    return h;
  }

  /* ---------- Settings ---------- */
  function setHtml(){
    const c=S.cfg;if(!c)return '<div class="rc-mute">Loading settings…</div>';
    const t=c.text||{},q=c.questions||{},d=c.docs||{},ag=d.agreement||{},it=d.items||{},b=c.bosso||{};
    const i=(k,l,v)=>`<label class="rc-f">${l}<input class="rc-in" value="${E(v||"")}" data-rc-s="${k}"></label>`,ta=(k,l,v,ph)=>`<label class="rc-f">${l}<textarea class="rc-ta" data-rc-s="${k}" placeholder="${E(ph||"")}">${E(v||"")}</textarea></label>`;
    const items=a=>(a||[]).map(x=>x.label+(x.url?" | "+x.url:"")).join("\n");
    return `<div class="rc-card"><h3>Apply page</h3><div class="rc-g2">${i("text.sales_headline","Sales headline",t.sales_headline)}${i("text.installer_headline","Installer headline",t.installer_headline)}${i("text.sales_sub","Sales line under it",t.sales_sub)}${i("text.installer_sub","Installer line under it",t.installer_sub)}
        ${ta("questions.sales","Sales questions, one per line",(q.sales||[]).join("\n"))}${ta("questions.installer","Installer questions, one per line",(q.installer||[]).join("\n"))}</div></div>
    <div class="rc-card"><h3>Portal</h3>${ta("text.welcome","Welcome message for a new applicant",t.welcome)}<label class="rc-f" style="max-width:220px">Quiz pass mark (%)<input class="rc-in" type="number" value="${c.pass_pct==null?80:c.pass_pct}" data-rc-s="pass_pct"></label></div>
    <div class="rc-card"><h3>Bosso dealer training email</h3><div class="rc-mute">Sent from your Gmail when a recruit presses "Request account" in their portal (or a manager presses "Email Bosso the request"). Use {name}, {email}, {phone}, {role} and {courses}.</div>
      <div class="rc-g2">${i("bosso.to","Send to (Bosso's training email)",b.to)}${i("bosso.cc","Copy",b.cc)}</div>${i("bosso.subject","Subject",b.subject)}${ta("bosso.body","Message",b.body)}</div>
    <div class="rc-card"><h3>CRM logins</h3><div class="rc-mute">Once someone is certified, their portal has a "Get my sign-in details" button. It creates their CRM login with their email and this starting password, and the CRM makes them set their own password the first time they sign in. Sales recruits get the door-to-door rep view; installers get the installer view. Leave it blank to keep adding logins by hand on the Team page.</div>
      <label class="rc-f" style="max-width:320px">Starting password (6+ characters)<input class="rc-in" autocomplete="off" value="${E((c.login||{}).start_password||"")}" data-rc-s="login.start_password"></label></div>
    <div class="rc-row"><button class="btn primary" type="button" data-rc="cfgSave">Save settings</button></div>`;
  }

  function paint(){
    const v=V();if(!v||view!=="recruit")return;
    const keepQ=document.activeElement&&document.activeElement.id==="rcQ",pos=keepQ?document.activeElement.selectionStart:0;
    const tabs=[["pipe","Pipeline"],["train","Training"],["progress","Progress"],["guides","Guides"],["pay","Pay"]].concat(adm()?[["settings","Settings"]]:[]);
    const cnt=t=>S.rows.filter(r=>r.track===t&&r.stage!=="notfit"&&r.stage!=="ghosted").length;
    v.innerHTML=`<div class="rc-hd"><h2>Recruiting</h2><button class="btn sm" type="button" data-rc="refresh">Refresh</button><span class="rc-mute">${S.at?"Updated "+S.at:""}</span><div class="pills" style="margin-left:auto">${[["sales","Sales"],["installer","Installers"]].map(t=>`<button class="pill" type="button" data-rc="track" data-v="${t[0]}" aria-pressed="${S.track===t[0]}">${t[1]} <span class="n">${cnt(t[0])}</span></button>`).join("")}</div></div>
      <div class="pills">${tabs.map(t=>`<button class="pill" type="button" data-rc="tab" data-v="${t[0]}" aria-pressed="${S.tab===t[0]}">${t[1]}</button>`).join("")}</div>
      ${S.err?`<div class="banner">${E(S.err)}</div>`:""}
      ${!S.loaded?'<div class="rc-mute">Loading recruits…</div>':S.tab==="pipe"?pipeHtml():S.tab==="train"?trainHtml():S.tab==="progress"?progHtml():S.tab==="guides"?guidesHtml():S.tab==="pay"?payHtml():setHtml()}
      ${S.open?sheetHtml():""}`;
    if(keepQ){const q=$("#rcQ");if(q){q.focus();try{q.setSelectionRange(pos,pos)}catch(e){}}}
  }
  function go(tab){S.tab=tab;if(tab==="train")loadTrain();if(tab==="guides")loadGuides();if(tab==="pay")loadPay();if(tab==="settings")loadCfg();paint()}
  const setPath=(o,path,val)=>{const p=path.split(".");let x=o;for(let i=0;i<p.length-1;i++)x=x[p[i]]=x[p[i]]||{};x[p[p.length-1]]=val};
  async function saveGuide(g){const r=await db.from("rec_guides").update({title:g.title,track:g.track,published:g.published,blocks:g.blocks,updated_at:new Date().toISOString(),updated_by:who()}).eq("id",g.id);if(r.error)say("Couldn't save the guide")}

  document.addEventListener("click",async e=>{
    const v=V();if(!v||v.hidden)return;
    if(e.target.hasAttribute&&e.target.hasAttribute("data-rc-scrim")){S.open=null;paint();return}
    const t=e.target.closest("[data-rc]");if(!t||!v.contains(t))return;
    const a=t.dataset.rc,val=t.dataset.v,r=cur();
    switch(a){
      case "refresh":t.disabled=true;await load();go(S.tab);say("Up to date");break;
      case "tab":go(val);break;
      case "track":S.track=val;paint();break;
      case "stage":S.stage=val;paint();break;
      case "copy":try{await navigator.clipboard.writeText(val);say("Link copied")}catch(_){prompt("Copy this link",val)}break;
      case "open":S.open=val;S.act=[];paint();loadAct();break;
      case "close":S.open=null;paint();break;
      case "add":S.adding=!S.adding;paint();break;
      case "addSave":{const nm=$("#rcAN").value.trim(),ph=$("#rcAP").value.replace(/\D/g,"").slice(-10),em=$("#rcAE").value.trim().toLowerCase();
        if(nm.length<2||ph.length<10){say("Add a name and a 10-digit phone");break}
        const x=await db.from("rec_recruits").insert({track:S.track,name:nm,phone:ph,email:em||null,recruiter_email:who(),manager_email:who(),source:"Added by hand"});
        if(x.error){say("Couldn't add them");break}S.adding=false;S.stage="training";say("Added");await load();
        {const nr=S.rows.find(k=>k.stage==="applied"&&k.source==="Added by hand"&&String(k.phone||"").replace(/\D/g,"").slice(-10)===ph);if(nr){await db.rpc("rec_set",{p_id:nr.id,p_action:"approve",p_note:null});await load()}}break}
      case "set":{if(!r)break;let note=null;
        if(val==="notfit"){note=prompt("Why isn't it a fit? (optional)");if(note===null)break}
        if(val==="certify"&&!confirm("Mark "+r.name+" certified? That opens their CRM login in the portal."))break;
        const x=await db.rpc("rec_set",{p_id:r.id,p_action:val,p_note:note||null});
        if(x.error||!(x.data&&x.data.ok)){say((x.data&&x.data.error)||"That didn't save");break}
        const msg=val==="approve"?"Training is open in their portal":val==="certify"?"Certified":"Saved";
        say(msg);await load();loadAct();break}
      case "bosso":{if(!r)break;const cs=[];if($("#rcBT").checked)cs.push("Technician training course");if($("#rcBSl").checked)cs.push("Sales training course");
        if(!cs.length){say("Pick at least one course");break}if(!r.email){say("Add their email first");break}
        if(!confirm("Email Bosso to onboard "+r.name+" for: "+cs.join(" and ")+"?"))break;
        t.disabled=true;const x=await fn({kind:"bosso",recruit_id:r.id,courses:cs});
        if(!x.ok){say(x.error||"The email didn't send");t.disabled=false;break}say("Request sent to Bosso");await load();loadAct();break}
      case "mail":{if(!r)break;t.disabled=true;const x=await fn({kind:"portal",recruit_id:r.id});say(x.ok?"Portal link emailed":(x.error||"The email didn't send"));t.disabled=false;loadAct();break}
      case "login":{if(!r)break;const em=$("#rcLE").value.trim().toLowerCase();const x=await db.from("rec_recruits").update({login_email:em||null}).eq("id",r.id);say(x.error?"Couldn't save":"Login linked");await load();break}
      case "note":{if(!r)break;const b=$("#rcNote").value.trim();if(!b)break;const x=await db.from("rec_activity").insert({recruit_id:r.id,by:who(),kind:"note",body:b});if(x.error){say("Couldn't add the note");break}loadAct();break}
      case "del":{if(!r||!confirm("Delete "+r.name+" and their training progress? This can't be undone."))break;const x=await db.from("rec_recruits").delete().eq("id",r.id);if(x.error){say("Couldn't delete");break}S.open=null;say("Deleted");await load();break}
      case "modAdd":{await db.from("rec_modules").insert({phase:val,track:"both",title:"New module",sort:S.mods.filter(m=>m.phase===val).length});loadTrain();break}
      case "modDel":{if(!confirm("Delete this module with its lessons and quiz?"))break;await db.from("rec_modules").delete().eq("id",val);loadTrain();break}
      case "lesAdd":{await db.from("rec_lessons").insert({module_id:val,title:"New lesson",sort:S.les.filter(l=>l.module_id===val).length});loadTrain();break}
      case "lesDel":{if(!confirm("Delete this lesson?"))break;await db.from("rec_lessons").delete().eq("id",val);loadTrain();break}
      case "qAdd":{await db.from("rec_questions").insert({module_id:val,prompt:"",options:["",""],answer:0,sort:S.qs.filter(q=>q.module_id===val).length});loadTrain();break}
      case "qDel":{await db.from("rec_questions").delete().eq("id",val);loadTrain();break}
      case "gAdd":{const title=prompt("Guide title");if(!title)break;const id=title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40)+"-"+Date.now().toString(36).slice(-4);
        await db.from("rec_guides").insert({id,title,track:S.track,blocks:[{type:"text",text:""}],sort:S.guides.length,updated_by:who()});loadGuides();break}
      case "gDel":{if(!confirm("Delete this guide?"))break;await db.from("rec_guides").delete().eq("id",val);loadGuides();break}
      case "bAdd":case "bUp":case "bDown":case "bDel":{const p=val.split(":"),g=S.guides.find(x=>x.id===p[0]);if(!g)break;const bl=g.blocks=g.blocks||[],i=+p[1];
        if(a==="bAdd")bl.push(p[1]==="link"?{type:"link",text:"",url:""}:{type:"text",text:""});
        if(a==="bDel")bl.splice(i,1);
        if(a==="bUp"&&i>0)[bl[i-1],bl[i]]=[bl[i],bl[i-1]];
        if(a==="bDown"&&i<bl.length-1)[bl[i+1],bl[i]]=[bl[i],bl[i+1]];
        await saveGuide(g);paint();break}
      case "compSave":{const x=await db.from("rec_config").upsert({id:"comp",data:S.comp,updated_at:new Date().toISOString(),updated_by:who()});say(x.error?"Couldn't save rates":"Rates saved");S.pay=null;loadPay();break}
      case "cfgSave":{const x=await db.from("rec_config").upsert({id:"main",data:S.cfg,updated_at:new Date().toISOString(),updated_by:who()});say(x.error?"Couldn't save settings":"Settings saved");break}
      case "uAdd":{const em=$("#rcUE").value.trim().toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){say("Enter their login email");break}await db.from("rec_upline").upsert({email:em,updated_by:who()});loadPay();break}
    }
  });
  document.addEventListener("change",async e=>{
    const v=V(),t=e.target;if(!v||v.hidden||!v.contains(t))return;
    const d=t.dataset,val=t.type==="checkbox"?t.checked:t.value;
    if(t.id==="rcStall"){S.stalled=t.checked;paint();return}
    if(d.rcUp){const r=cur();if(!r)return;const x=await db.from("rec_recruits").update({[d.rcUp]:val||null}).eq("id",r.id);say(x.error?"Couldn't save":"Saved");await load();return}
    if(d.rcF){const p=d.rcF.split(":"),tb=p[0],id=p[1],k=p[2];let x=val;
      if(k==="sort"||k==="minutes"||k==="answer")x=val===""?(k==="minutes"?null:0):+val;
      if(k==="options")x=String(val).split("\n").map(s=>s.trim()).filter(Boolean);
      const r=await db.from(tb).update({[k]:x}).eq("id",id);if(r.error){say("Couldn't save that");return}
      const arr=tb==="rec_modules"?S.mods:tb==="rec_lessons"?S.les:S.qs,row=arr.find(o=>o.id===id);if(row)row[k]=x;
      if(["track","phase","kind","options","published","sort"].includes(k))paint();return}
    if(d.rcG){const p=d.rcG.split(":"),g=S.guides.find(x=>x.id===p[0]);if(!g)return;g[p[1]]=val;await saveGuide(g);return}
    if(d.rcB){const p=d.rcB.split(":"),g=S.guides.find(x=>x.id===p[0]);if(!g)return;g.blocks[+p[1]][p[2]]=val;await saveGuide(g);return}
    if(d.rcImg){const g=S.guides.find(x=>x.id===d.rcImg),f=t.files&&t.files[0];if(!g||!f)return;
      if(f.size>8*1024*1024){say("Pick an image under 8 MB");return}
      const ext=(f.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,""),path="guides/"+g.id+"/"+Date.now().toString(36)+"."+ext;
      say("Uploading…");const up=await db.storage.from("recruiting").upload(path,f,{contentType:f.type,upsert:false});
      if(up.error){say("Upload failed");return}
      const pu=db.storage.from("recruiting").getPublicUrl(path);(g.blocks=g.blocks||[]).push({type:"image",url:pu.data.publicUrl});await saveGuide(g);say("Image added");paint();return}
    if(d.rcC){const k=d.rcC;S.comp=S.comp||{};S.comp[k]=k==="self_sources"?String(val).split(",").map(s=>s.trim()).filter(Boolean):k==="setter_on"?!!val:(val===""?null:+val);return}
    if(d.rcS){const k=d.rcS;let x=val;
      if(k==="pass_pct")x=Math.max(1,Math.min(100,+val||80));
      if(k.indexOf("questions.")===0)x=String(val).split("\n").map(s=>s.trim()).filter(Boolean);
      if(k.indexOf("docs.items.")===0)x=String(val).split("\n").map(s=>s.trim()).filter(Boolean).map(s=>{const i=s.indexOf("|");return i<0?{label:s,url:""}:{label:s.slice(0,i).trim(),url:s.slice(i+1).trim()}});
      setPath(S.cfg,k,x);return}
    if(d.rcU){const p=d.rcU.split(":");const x=await db.from("rec_upline").update({[p[1]]:String(val).trim().toLowerCase()||null,updated_at:new Date().toISOString(),updated_by:who()}).eq("email",p[0]);say(x.error?"Couldn't save":"Saved");S.pay=null;loadPay();return}
  });
  document.addEventListener("input",e=>{if(e.target.id==="rcQ"){S.q=e.target.value;paint()}});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&S.open&&view==="recruit"){S.open=null;paint()}});

  /* ---------- Live updates ----------
     New applicants and stage changes show up on their own: a realtime listener on rec_recruits plus a check every 20 seconds
     while the page is open. Neither redraws the page while someone is typing in a field; the Refresh button always does. */
  let liveT=null,liveSub=false,liveWait=null;
  const typing=()=>{const el=document.activeElement;return !!(el&&/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)&&V()&&V().contains(el))};
  async function quiet(){
    if(view!=="recruit"||document.hidden||typing()||S.adding)return;
    if(S.tab!=="pipe"&&S.tab!=="progress")return;
    const before=JSON.stringify(S.rows);const b=await db.rpc("rec_board");if(b.error||typing())return;
    S.at=new Date().toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"});
    if(JSON.stringify(b.data||[])!==before){S.rows=b.data||[];if(S.open&&!cur())S.open=null;paint();if(S.open)loadAct()}
  }
  function live(){
    clearInterval(liveT);liveT=setInterval(quiet,20000);
    if(liveSub)return;liveSub=true;
    try{db.channel("rec-live").on("postgres_changes",{event:"*",schema:"public",table:"rec_recruits"},()=>{clearTimeout(liveWait);liveWait=setTimeout(quiet,800)}).subscribe()}catch(e){}
  }

  /* ---------- First sign-in: set your own password ----------
     Logins created from the portal start on the shared starting password and carry must_change. Until the person
     picks their own password this covers the whole CRM. */
  function mustChange(u,force){
    if(!u||(!force&&!(u.user_metadata||{}).must_change)||document.getElementById("rcPw"))return;
    document.body.insertAdjacentHTML("beforeend",`<div id="rcPw" style="position:fixed;inset:0;z-index:60;background:var(--night);display:grid;place-items:center;padding:20px"><form style="width:min(400px,100%);display:grid;gap:12px;background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:20px">
      <h2 style="font-family:var(--display);margin:0;font-size:22px">${force?"Set a new password":"Set your password"}</h2><p style="margin:0;color:var(--mute);font-size:14px">${force?"Pick a new password to finish resetting it.":"You signed in with the starting password. Pick your own to continue."} Use at least 8 characters.</p>
      <input class="rc-in" id="rcPw1" type="password" autocomplete="new-password" placeholder="New password" style="font-size:16px;padding:12px"><input class="rc-in" id="rcPw2" type="password" autocomplete="new-password" placeholder="Type it again" style="font-size:16px;padding:12px">
      <p id="rcPwE" style="margin:0;color:var(--bad);font-size:14px" hidden></p><button class="btn primary" type="submit">Save and continue</button></form></div>`);
    document.querySelector("#rcPw form").addEventListener("submit",async e=>{
      e.preventDefault();const a=$("#rcPw1").value,b2=$("#rcPw2").value,er=$("#rcPwE"),bad=m=>{er.textContent=m;er.hidden=false};
      if(a.length<8)return bad("Use at least 8 characters.");if(a!==b2)return bad("Those don't match.");
      const r=await db.auth.updateUser({password:a,data:{must_change:false}});
      if(r.error)return bad(/different/i.test(r.error.message)?"Pick a password that isn't the starting one.":r.error.message);
      try{sessionStorage.removeItem("rcPwReset")}catch(_){}
      const o=document.getElementById("rcPw");if(o)o.remove();say("Password saved");
    });
  }
  const resetting=()=>{try{return sessionStorage.getItem("rcPwReset")==="1"}catch(e){return false}};
  try{db.auth.getSession().then(s=>mustChange(s&&s.data&&s.data.session&&s.data.session.user,resetting()));db.auth.onAuthStateChange((ev,sess)=>{if(sess&&sess.user)mustChange(sess.user,resetting())})}catch(e){}

  /* ---------- Forgot password ----------
     A "Forgot password?" link on the sign-in screen asks the recruit-mail function to email a reset link (CRM address + ?reset=<one-time code>).
     Opening that link signs the person in with the code and shows the "Set a new password" screen. */
  function forgotLink(){
    const m=document.getElementById("loginMsg");if(!m)return;
    {const x=m.textContent,y=x.replace(/Forgot your password\? Ask your manager to reset it\.?/,"").replace(/,? or ask your manager to reset your password\.?/," or press Forgot password.");if(y!==x)m.textContent=y}
    if(document.getElementById("rcForgot"))return;
    m.insertAdjacentHTML("afterend",'<button type="button" id="rcForgot" style="background:none;border:0;color:inherit;text-decoration:underline;cursor:pointer;font-size:14px;padding:6px;justify-self:center">Forgot password?</button>');
    document.getElementById("rcForgot").addEventListener("click",async function(){
      const em=String((document.getElementById("loginEmail")||{}).value||"").trim().toLowerCase();
      if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){m.textContent="Type your email above first, then press Forgot password.";return}
      this.disabled=true;m.textContent="Sending…";
      try{await fetch(C.supabaseUrl+"/functions/v1/recruit-mail",{method:"POST",headers:{"Content-Type":"application/json",apikey:C.supabaseAnonKey},body:JSON.stringify({kind:"forgot",email:em})})}catch(e){}
      m.textContent="If that email has a login, a reset link is on its way. Check your inbox and spam.";this.disabled=false;
    });
  }
  try{const g=document.getElementById("gate");if(g){new MutationObserver(forgotLink).observe(g,{childList:true,subtree:true});forgotLink()}}catch(e){}
  (function(){
    let code="";try{code=new URLSearchParams(location.search).get("reset")||""}catch(e){}
    if(code.length<20)return;
    try{history.replaceState(null,"",location.pathname)}catch(e){}
    let n=0;const t=setInterval(async()=>{
      if(++n>60){clearInterval(t);return}
      if(typeof db==="undefined"||!db||!db.auth)return;
      clearInterval(t);
      try{sessionStorage.setItem("rcPwReset","1")}catch(e){}
      const r=await db.auth.verifyOtp({token_hash:code,type:"recovery"});
      if(r.error){try{sessionStorage.removeItem("rcPwReset")}catch(e){}const m=document.getElementById("loginMsg");if(m)m.textContent="That reset link has expired or was already used. Press Forgot password to get a new one.";else alert("That reset link has expired or was already used.");return}
      if(r.data&&r.data.user)mustChange(r.data.user,true);
    },200);
  })();

  const _setView=setView;
  setView=function(v){
    _setView(v);
    const s=V();if(s)s.hidden=view!=="recruit";
    if(view==="recruit"){
      if(!S.trackSet){S.trackSet=true;try{if(myRole==="ops")S.track="installer"}catch(e){}}
      document.querySelectorAll("main > section").forEach(x=>{if(x.id!=="v-recruit")x.hidden=true});
      const k=$("#kpis");if(k)k.hidden=true;const nb=$("#newBtn");if(nb)nb.hidden=true;
      if(!adm()&&S.tab==="settings")S.tab="pipe";
      paint();load();go(S.tab);live();
    } else {clearInterval(liveT);const nb=$("#newBtn");if(nb&&nb.hidden&&!document.body.classList.contains("installer-only"))nb.hidden=false}
  };
  const _renderAll=renderAll;
  renderAll=function(){if(view==="recruit"){const k=$("#kpis");if(k)k.hidden=true;return}_renderAll()};
  try{renderTabs()}catch(e){}
})();
