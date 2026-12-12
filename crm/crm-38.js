/* ---------- Settings tab (was "Automations") + Content engine controls ----------
   The Automations page becomes "Settings" at the bottom of the menu. On top: the content engine's
   switches (on/off, auto-replace rejected drafts, brand footage, how far ahead to draft), its last runs,
   and whether Buffer is connected. Below: the automation flow cards from crm-34, unchanged.
   Engine settings live in content_config row 1 under "engine"; the content-engine edge function reads them. */
(function(){
  if(typeof setView!=="function")return;
  TAB_NAMES.auto="Settings";
  Object.keys(ROLE_TABS).forEach(r=>{const a=ROLE_TABS[r];const i=a.indexOf("auto");if(i>=0){a.splice(i,1);a.push("auto")}});
  document.head.insertAdjacentHTML("beforeend",`<style>
  #ceBox{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:16px;display:grid;gap:14px;margin-bottom:6px}
  #ceBox h3{margin:0;font-family:var(--display);font-size:18px;display:flex;align-items:center;gap:10px}
  .ce-row{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:10px 0;border-top:1px solid var(--line)}
  .ce-row:first-of-type{border-top:0}
  .ce-row b{display:block;font-weight:600}.ce-row small{color:var(--faint);font-size:12.5px}
  .ce-sw{position:relative;width:46px;height:26px;flex:none;border-radius:999px;border:1px solid var(--line);background:var(--raise);cursor:pointer;padding:0}
  .ce-sw::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:var(--faint);transition:left .15s}
  .ce-sw[aria-pressed="true"]{background:rgba(125,220,154,.2);border-color:rgba(125,220,154,.5)}
  .ce-sw[aria-pressed="true"]::after{left:23px;background:#7ddc9a}
  .ce-num{display:flex;gap:6px;align-items:center}.ce-num button{width:30px;height:30px;border-radius:8px;border:1px solid var(--line);background:var(--raise);cursor:pointer}
  .ce-num span{min-width:22px;text-align:center;font-weight:700;font-variant-numeric:tabular-nums}
  .ce-st{display:grid;gap:6px;font-size:13px;color:var(--mute)}
  .ce-st .ok{color:#7ddc9a}.ce-st .warn{color:var(--warn)}.ce-st .bad{color:var(--bad)}
  .ce-runs{display:grid;gap:4px;font-size:12.5px;color:var(--faint);max-height:140px;overflow:auto}
  </style>`);
  const DEF={enabled:true,autoReplace:true,useBrand:true,daysAhead:2,maxPerRun:3};
  let cfgAll=null,eng={...DEF},runs=[],q={review:0,approved:0,waiting:0,err:""},loading=false;
  const $=s=>document.querySelector(s);
  const ago=iso=>{if(!iso)return"never";const s=(Date.now()-new Date(iso))/1e3;if(s<60)return"just now";if(s<3600)return`${Math.floor(s/60)} min ago`;if(s<86400)return`${Math.floor(s/3600)} hr ago`;return`${Math.floor(s/86400)}d ago`};
  async function load(){
    if(loading)return;loading=true;
    try{
      const [c,r,p]=await Promise.all([
        db.from("content_config").select("data").eq("id",1).maybeSingle(),
        db.from("automation_runs").select("started_at,status,summary,node_results").eq("automation_id","content-engine").order("started_at",{ascending:false}).limit(12),
        db.from("content_posts").select("status,error,for_date").in("status",["review","approved","scheduled"]).limit(500)]);
      cfgAll=c.data?.data||{};eng={...DEF,...(cfgAll.engine||{})};runs=r.data||[];
      const P=p.data||[];q.review=P.filter(x=>x.status==="review").length/2;q.approved=P.filter(x=>x.status==="approved").length/2;q.scheduled=P.filter(x=>x.status==="scheduled").length/2;
      q.err=(P.find(x=>x.status==="approved"&&x.error)||{}).error||"";
      const lastLog=(runs[0]?.node_results?.log?.out)||"";q.bufferMissing=/Buffer API key not set/.test(lastLog)||/waiting on Buffer key/i.test(runs[0]?.summary||"");
    }catch(e){}
    loading=false;render();
  }
  async function save(){
    const {data}=await db.from("content_config").select("data").eq("id",1).maybeSingle();
    const next={...(data?.data||{}),engine:eng};
    const {error}=await db.from("content_config").update({data:next,updated_at:new Date().toISOString()}).eq("id",1);
    if(typeof toast==="function")toast(error?"Couldn't save: "+error.message:"Saved ✓ the engine uses this on its next run");
  }
  function sw(k,label,sub){return `<div class="ce-row"><div><b>${label}</b><small>${sub}</small></div><button class="ce-sw" data-ce-sw="${k}" aria-pressed="${!!eng[k]}" aria-label="${label}"></button></div>`}
  function num(k,label,sub,min,max){return `<div class="ce-row"><div><b>${label}</b><small>${sub}</small></div><div class="ce-num"><button data-ce-n="${k}" data-d="-1" data-min="${min}" data-max="${max}">−</button><span>${eng[k]}</span><button data-ce-n="${k}" data-d="1" data-min="${min}" data-max="${max}">+</button></div></div>`}
  function html(){
    const last=runs[0];
    const buf=q.bufferMissing?`<span class="warn">● Buffer not connected yet. Approved posts wait until a Buffer API key is added.</span>`:`<span class="ok">● Buffer connected</span>`;
    return `<h3>🎬 Content engine <span class="fl-pill ${eng.enabled?"live":"paused"}" style="margin-left:auto">${eng.enabled?"On":"Off"}</span></h3>
      <div class="ce-st">
        <div>Runs every 10 minutes. Last run: <b style="color:var(--ink)">${esc(ago(last?.started_at))}</b>${last?` · ${esc(last.summary||last.status)}`:""}</div>
        <div>Waiting for your approval: <b style="color:var(--ink)">${q.review}</b> · Approved: <b style="color:var(--ink)">${q.approved}</b> · In Buffer: <b style="color:var(--ink)">${q.scheduled||0}</b></div>
        <div>${buf}</div>${q.err?`<div class="bad">Last Buffer error: ${esc(q.err)}</div>`:""}
      </div>
      <div>
        ${sw("enabled","Content engine on","Drafts posts for the 9am, 1pm and 7pm slots from the library. Nothing posts until you approve it.")}
        ${sw("autoReplace","Replace rejected drafts","When you reject a draft and leave \"make a replacement\" checked, it picks different footage and rewrites the caption using your reason and note.")}
        ${sw("useBrand","Use Bosso brand footage when ours runs out","Brand footage is never captioned as our install or a local job.")}
        ${num("daysAhead","Days to draft ahead","How far ahead it keeps slots filled (0 = today only).",0,5)}
        ${num("maxPerRun","New drafts per run","Caps how many drafts it writes every 10 minutes.",1,6)}
      </div>
      ${runs.length?`<div><div class="plabel" style="margin-bottom:6px">Recent runs</div><div class="ce-runs">${runs.map(r=>`<div>${esc(new Date(r.started_at).toLocaleString([], {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}))} · ${esc(r.summary||r.status)}</div>`).join("")}</div></div>`:""}`;
  }
  function render(){
    const v=$("#v-auto");if(!v||v.hidden)return;
    let box=$("#ceBox");
    if(!box){const hd=v.querySelector(".au-hd");const anchor=hd||v.firstElementChild;if(!anchor)return;anchor.insertAdjacentHTML("afterend",`<div id="ceBox"></div>`);box=$("#ceBox")}
    const fb=$("#flowsBox");if(fb&&box.nextElementSibling!==fb)fb.before(box);
    box.innerHTML=cfgAll?html():`<div class="hint">Loading settings…</div>`;
    const t=v.querySelector(".au-hd h2, .au-hd h1");if(t&&/automation/i.test(t.textContent))t.textContent="Settings";
  }
  document.addEventListener("click",e=>{
    const s=e.target.closest("[data-ce-sw]");if(s){const k=s.dataset.ceSw;eng[k]=!eng[k];render();save();return}
    const n=e.target.closest("[data-ce-n]");if(n){const k=n.dataset.ceN;eng[k]=Math.max(+n.dataset.min,Math.min(+n.dataset.max,(+eng[k]||0)+ +n.dataset.d));render();save();return}
  });
  const _setView=setView;
  setView=function(v){_setView(v);if(view==="auto"){setTimeout(render,0);load()}};
  new MutationObserver(()=>{const v=$("#v-auto");if(v&&!v.hidden&&!$("#ceBox"))render()}).observe(document.querySelector("main"),{childList:true,subtree:true});
  setInterval(()=>{const v=$("#v-auto");if(v&&!v.hidden)load()},60000);
  if(typeof renderTabs==="function")try{renderTabs()}catch(e){}
})();
